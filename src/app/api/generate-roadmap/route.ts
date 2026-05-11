import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db } from '@/lib/db'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced'

interface GenerateRoadmapRequest {
  interests: string
  currentSkills: string
  experienceLevel: ExperienceLevel
  careerGoals: string
}

const SYSTEM_PROMPT = `You are an expert career advisor and roadmap generator. When given a user's profile (interests, current skills, experience level, and career goals), you create a detailed, personalized career roadmap in Markdown format.

Your roadmap MUST include these sections:
1. **Profile Summary** - A brief recap of the user's profile
2. **Current Assessment** - An honest evaluation of where they are now
3. **Short-Term Goals (0-3 months)** - Specific, actionable steps they can take immediately
4. **Medium-Term Goals (3-6 months)** - Growth targets for the near future
5. **Long-Term Goals (6-18 months)** - Strategic milestones to work toward
6. **Skills to Develop** - Prioritized list of skills to learn or improve, with reasoning
7. **Recommended Resources** - Specific courses, books, tools, or communities (be realistic and practical)
8. **Key Milestones** - Checkpoint goals to track progress

Guidelines:
- Be specific and personalized — reference the user's actual interests, skills, and goals
- Tailor advice to their experience level (beginners need fundamentals, advanced need leadership/strategy)
- Use clear headings, bullet points, and bold text for readability
- Be encouraging but honest about challenges
- Include practical, actionable advice — not generic platitudes
- Use emojis sparingly for visual section markers
- Format the response as clean Markdown`

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRoadmapRequest = await request.json()

    const { interests, currentSkills, experienceLevel, careerGoals } = body

    // Validation
    if (!interests?.trim() && !currentSkills?.trim() && !careerGoals?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please provide at least your interests, skills, or career goals.' },
        { status: 400 }
      )
    }

    const validLevels: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced']
    if (experienceLevel && !validLevels.includes(experienceLevel)) {
      return NextResponse.json(
        { success: false, error: 'Invalid experience level. Must be Beginner, Intermediate, or Advanced.' },
        { status: 400 }
      )
    }

    const level = experienceLevel || 'Beginner'

    // Build the user message from profile data
    const userMessage = `Please create a personalized career roadmap for me based on my profile:

**Interests:** ${interests?.trim() || 'Not specified'}
**Current Skills:** ${currentSkills?.trim() || 'Not specified'}
**Experience Level:** ${level}
**Career Goals:** ${careerGoals?.trim() || 'Not specified'}

Generate a comprehensive, actionable career roadmap tailored to my specific situation.`

    // Call Gemini to generate the roadmap
    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY is not defined')
      return NextResponse.json(
        { success: false, error: 'AI configuration error. Please check server logs.' },
        { status: 500 }
      )
    }

    const model = genAI.getGenerativeModel({ model: 'models/gemini-flash-latest' })

    const result = await model.generateContent(`${SYSTEM_PROMPT}\n\n${userMessage}`)
    const roadmapContent = result.response.text()

    if (!roadmapContent) {
      return NextResponse.json(
        { success: false, error: 'Failed to generate roadmap. The AI returned an empty response.' },
        { status: 500 }
      )
    }

    // Save profile and roadmap to database
    const profile = await db.profile.create({
      data: {
        interests: interests?.trim() || '',
        currentSkills: currentSkills?.trim() || '',
        experienceLevel: level,
        careerGoals: careerGoals?.trim() || '',
      },
    })

    await db.roadmap.create({
      data: {
        content: roadmapContent,
        profileId: profile.id,
      },
    })

    return NextResponse.json({
      success: true,
      roadmap: roadmapContent,
      profileId: profile.id,
    })
  } catch (error) {
    console.error('Error generating roadmap:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to generate roadmap. Please try again.' },
      { status: 500 }
    )
  }
}
