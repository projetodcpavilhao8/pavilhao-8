import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import RankingHero from "@/components/ranking/RankingHero";
import { useRanking } from "@/hooks/use-ranking";
import TrainingCards from "@/components/TrainingCards";
import PromoCard from "@/components/PromoCard";
import ScheduleModal from "@/components/ScheduleModal";
import AboutSection from "@/components/AboutSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import CTASection from "@/components/CTASection";
import ContactSection from "@/components/ContactSection";
import ConsultationModal from "@/components/ConsultationModal";
import DeveloperCredit from "@/components/DeveloperCredit";

const Index = () => {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [initialModality, setInitialModality] = useState<string | undefined>();

  const { data: ranking } = useRanking();
  const { hash } = useLocation();

  // Links do menu vindos de outra página (ex.: /ranking -> /#sobre)
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  const openSchedule = (modality?: string) => {
    setInitialModality(modality);
    setScheduleOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar onScheduleClick={() => openSchedule()} onConsultClick={() => setConsultOpen(true)} />
      {ranking ? (
        <RankingHero ranking={ranking} onScheduleClick={() => openSchedule()} />
      ) : (
        <HeroSection onScheduleClick={() => openSchedule()} />
      )}
      <PromoCard onScheduleClick={() => openSchedule()} />
      <TrainingCards onScheduleClick={openSchedule} />
      <AboutSection />
      <TestimonialsSection />
      <CTASection onScheduleClick={() => openSchedule()} />
      <ContactSection />
      <ScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        initialModality={initialModality}
      />
      <ConsultationModal open={consultOpen} onOpenChange={setConsultOpen} />
      <DeveloperCredit inline={!!ranking} />
    </div>
  );
};

export default Index;
