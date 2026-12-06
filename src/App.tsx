import { useCallback, useEffect, useState } from "react";
import { useRoute } from "./lib/route";
import { getSampleResult, saveSampleResult } from "./lib/sampleResults";
import { performPipeline } from "./lib/pipelineClient";
import { Navbar } from "./components/Navbar";
import { Hero, type HeroSubmission } from "./components/Hero";
import { StatsBar } from "./components/StatsBar";
import { Walkthrough } from "./components/Walkthrough";
import { Problem } from "./components/Problem";
import { HowItWorks } from "./components/HowItWorks";
import { WhoWeHelp } from "./components/WhoWeHelp";
import { FunnelMath } from "./components/FunnelMath";
import { DoneForYou } from "./components/DoneForYou";
import { Deliverables } from "./components/Deliverables";
import { Proof } from "./components/Proof";
import { FreeSample, type SelectedVolume } from "./components/FreeSample";
import { FAQ } from "./components/FAQ";
import { CTACard } from "./components/CTACard";
import { Footer } from "./components/Footer";
import { DotPattern } from "./components/ui/dot-pattern";
import { SamplePreviewView } from "./components/SamplePreviewView";
import { WorkflowProgress } from "./components/WorkflowProgress";
import type { PipelineResult } from "./server/pipeline/types";
import type { SavedSampleResult } from "./lib/sampleResults";
import { LegalPage } from "./components/LegalPage";
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_NOTE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_NOTE } from "./config/legal";

export default function App() {
  const [loading, setLoading] = useState(false);
  const [workflowStep, setWorkflowStep] = useState(1);
  const [activeSample, setActiveSample] = useState<{
    id: string;
    saved: SavedSampleResult;
  } | null>(null);
  const [selectedVolume, setSelectedVolume] = useState<SelectedVolume | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const route = useRoute();

  useEffect(() => {
    if (route.name !== "home") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [route.name, route.name === "sample" ? (route as { slug?: string }).slug : ""]);

  useEffect(() => {
    if (!loading) return;
    setWorkflowStep(1);
    const timers = [
      window.setTimeout(() => setWorkflowStep(2), 1800),
      window.setTimeout(() => setWorkflowStep(3), 5000),
      window.setTimeout(() => setWorkflowStep(4), 10000),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [loading]);

  const goHome = useCallback(() => {
    window.location.hash = "/";
  }, []);

  const handleLookup = useCallback(async (submission: HeroSubmission) => {
    setLoading(true);
    setWorkflowStep(1);
    setLookupError(null);
    setActiveSample(null);
    let sampleId: string | undefined;
    let latestSaved: SavedSampleResult | undefined;

    const publishProgress = (result: PipelineResult) => {
      const isFirstUpdate = !sampleId;
      const saved = { data: result, selectedVolume };
      latestSaved = saved;
      sampleId = saveSampleResult(saved, sampleId);
      setActiveSample({ id: sampleId, saved });
      if (isFirstUpdate) {
        window.location.hash = `#/sample/${encodeURIComponent(sampleId)}`;
      }
    };

    try {
      await performPipeline(
        {
          domain: submission.mode === "website" ? submission.value : undefined,
          businessDescription:
            submission.businessDescription ||
            (submission.mode === "description" ? submission.value : undefined),
          targetAudience: submission.targetAudience,
          location: submission.location,
          niche: submission.niche,
        },
        publishProgress
      ).then(publishProgress);
    } catch (error) {
      console.error("Unable to open the sample results page.", error);
      const message = "We couldn't finish preparing your sample. Please try again.";
      if (sampleId && latestSaved) {
        const failed = {
          ...latestSaved,
          data: {
            ...latestSaved.data,
            status: "failed" as const,
            errorMessage: message,
          },
        };
        saveSampleResult(failed, sampleId);
        setActiveSample({ id: sampleId, saved: failed });
      } else {
        setLookupError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedVolume]);

  if (route.name === "terms" || route.name === "privacy") {
    const isTerms = route.name === "terms";
    return (
      <div className="relative min-h-screen bg-canvas text-ink antialiased">
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <DotPattern
            width={22}
            height={22}
            cx={1.2}
            cy={1.2}
            cr={1.25}
            className="fill-[var(--dot)] [mask-image:radial-gradient(125%_95%_at_50%_45%,#000_62%,rgba(0,0,0,0.35)_100%)]"
          />
        </div>
        <div className="relative z-10">
          <Navbar />
          <main>
            <LegalPage
              eyebrow={isTerms ? "Legal" : "Your data"}
              title={isTerms ? "Terms of Service" : "Privacy Policy"}
              intro={isTerms ? TERMS_INTRO : PRIVACY_INTRO}
              sections={isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS}
              note={isTerms ? TERMS_NOTE : PRIVACY_NOTE}
              onBack={goHome}
              onNavigate={(path) => {
                window.location.pathname = path;
              }}
            />
          </main>
          <Footer />
        </div>
      </div>
    );
  }

  if (route.name === "sample") {
    return (
      <div className="relative min-h-screen bg-canvas text-ink antialiased">
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <DotPattern
            width={22}
            height={22}
            cx={1.2}
            cy={1.2}
            cr={1.25}
            className="fill-[var(--dot)] [mask-image:radial-gradient(125%_95%_at_50%_45%,#000_62%,rgba(0,0,0,0.35)_100%)]"
          />
        </div>
        <div className="relative z-10">
          <Navbar />
          <main>
            <SamplePreviewView
              slug={route.slug}
              onBack={goHome}
              result={
                activeSample?.id === route.slug
                  ? activeSample.saved
                  : getSampleResult(route.slug)
              }
            />
          </main>
          <Footer />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-canvas text-ink antialiased">
      {/* Primary Page Canvas: MagicUI DotPattern with subtle #CBD5E1 dots & soft edge fade */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <DotPattern
          width={22}
          height={22}
          cx={1.2}
          cy={1.2}
          cr={1.25}
          className="fill-[var(--dot)] [mask-image:radial-gradient(125%_95%_at_50%_45%,#000_62%,rgba(0,0,0,0.35)_100%)]"
        />
      </div>

      <div className="relative z-10">
        <Navbar />
        <main>
          <Hero
            onSubmit={handleLookup}
            loading={loading}
            selectedVolume={selectedVolume}
            onClearVolume={() => setSelectedVolume(null)}
            requestError={lookupError}
          />
          {loading && (
            <div className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 md:px-8">
              <WorkflowProgress step={workflowStep} />
            </div>
          )}
          <StatsBar />
          <Walkthrough />
          <Problem />
          <HowItWorks />
          <WhoWeHelp />
          <FunnelMath />
          <DoneForYou />
          <Deliverables />
          <Proof />
          <FreeSample onSelectVolume={setSelectedVolume} />
          <FAQ />
          <CTACard onSubmit={handleLookup} loading={loading} />
        </main>
        <Footer />
      </div>
    </div>
  );
}
