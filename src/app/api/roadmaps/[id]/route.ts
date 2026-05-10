import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id || id.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Profile ID is required' },
        { status: 400 }
      )
    }

    const profile = await db.profile.findUnique({
      where: { id },
      include: { roadmaps: true },
    })

    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Profile not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      profile: {
        id: profile.id,
        interests: profile.interests,
        currentSkills: profile.currentSkills,
        experienceLevel: profile.experienceLevel,
        careerGoals: profile.careerGoals,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
      roadmaps: profile.roadmaps.map((roadmap) => ({
        id: roadmap.id,
        content: roadmap.content,
        createdAt: roadmap.createdAt,
        updatedAt: roadmap.updatedAt,
      })),
    })
  } catch (error) {
    console.error('Error fetching roadmap:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch roadmap. Please try again later.' },
      { status: 500 }
    )
  }
}
