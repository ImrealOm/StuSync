import { useEffect } from 'react'
import { siteConfig } from '@/config/site'
import {
  CommunityPreviewSection,
  FaqSection,
  FeaturesSection,
  HeroSection,
  HowItWorksSection,
  ProblemSection,
} from '@/features/landing'

export function HomePage() {
  useEffect(() => {
    document.title = `${siteConfig.name} — ${siteConfig.tagline}`
  }, [])

  return (
    <>
      <HeroSection />
      <ProblemSection />
      <HowItWorksSection />
      <FeaturesSection />
      <CommunityPreviewSection />
      <FaqSection />
    </>
  )
}
