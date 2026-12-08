"use client";

import { useCallback, useEffect, useState } from "react";
import { useRoute } from "./lib/route";
import {
  getSampleResult,
  getSampleSessionToken,
  saveSampleResult,
} from "./lib/sampleResults";
import { performCampaignPipeline } from "./lib/pipelineClient";
import { startAuthSync } from "./lib/authSync";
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
import type { PipelineResult } from "./lib/campaignTypes";
import type { SavedSampleResult } from "./lib/sampleResults";
import { LegalPage } from "./components/LegalPage";
import { AuthView } from "./components/AuthView";
import { CampaignSetupView } from "./components/CampaignSetupView";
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

  useEffect(() => startAuthSync(), []);

  useEffect(() => {
    if (!loading || !activeSample) return;
    const sampleId = activeSample.id;
    const advance = (step: number) => {
      setActiveSample((current) => {
        if (!current || current.id !== sampleId || current.saved.data.status !== "processing") {
          return current;
        }
        const saved = {
          ...current.saved,
          data: { ...current.saved.data, workflowStep: step },
        };
        saveSampleResult(saved, sampleId);
        return { id: sampleId, saved };
      });
    };
    const timers = [
      window.setTimeout(() => advance(2), 1800),
      window.setTimeout(() => advance(3), 5000),
      window.setTimeout(() => advance(4), 10000),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [loading, activeSample?.id]);

  const goHome = useCallback(() => {
    window.location.hash = "/";
  }, []);

  const handleLookup = useCallback(async (submission: HeroSubmission) => {
    setLoading(true);
    setWorkflowStep(1);
    setLookupError(null);
    setActiveSample(null);
    const sampleSessionToken = getSampleSessionToken();
    const website = submission.mode === "website" ? submission.value : undefined;
    const description =
      submission.businessDescription ||
      (submission.mode === "description" ? submission.value : undefined);
    const placeholder: PipelineResult = {
      engineUsed: "mock",
      status: "processing",
      workflowStep: 1,
      sampleSessionToken,
      businessSummary: description || (website ? `Reading ${website} to understand your offer.` : "Understanding your offer."),
      icpSummary: `Decision makers at ${submission.targetAudience || "your ideal buyer"} in ${submission.location || "your target market"}.`,
      estimatedMatches: 0,
      estimatedReplies: 0,
      estimatedMeetings: 0,
      leads: [],
      deliveryNote: "Preparing your sample. No messages have been sent.",
    };
    let latestSaved: SavedSampleResult = {
      data: placeholder,
      selectedVolume,
      sampleSessionToken,
    };
    let sampleId = saveSampleResult(latestSaved);
    setActiveSample({ id: sampleId, saved: latestSaved });
    window.location.hash = `#/sample/${encodeURIComponent(sampleId)}`;

    const publishProgress = (result: PipelineResult) => {
      const saved = { data: result, selectedVolume, sampleSessionToken };
      latestSaved = saved;
      sampleId = saveSampleResult(saved, sampleId);
      setActiveSample({ id: sampleId, saved });
    };

    try {
      await performCampaignPipeline(
        {
          websiteUrl: website,
          plainTextOffer: description,
          targetRoles: submission.targetAudience,
          niche: submission.niche,
          sample_session_token: sampleSessionToken,
          regions: submission.location
            ? submission.location.split(/[,;]+/).map((region) => region.trim()).filter(Boolean)
            : ["Ghana", "United States", "United Kingdom"],
          tier: "FREE_SAMPLE",
        },
        publishProgress
      ).then((campaignResult) => {
        sampleId = campaignResult.sampleRunId || sampleId;
        window.location.hash = `#/sample/${encodeURIComponent(sampleId)}`;
        publishProgress(campaignResult);
      });
    } catch (error) {
      console.error("Unable to open the sample results page.", error);
      const message = "We couldn't finish preparing your sample. Please try again.";
      if (sampleId) {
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

  if (route.name === "auth") {
    return (
      <div className="relative min-h-screen bg-canvas text-ink antialiased">
        <div className="relative z-10">
          <Navbar />
          <main>
            <AuthView
              sampleRunId={route.sampleRunId}
              onBack={() => {
                window.location.hash = `#/sample/${encodeURIComponent(route.sampleSlug)}`;
              }}
            />
          </main>
          <Footer />
        </div>
      </div>
    );
  }

  if (route.name === "campaign") {
    return (
      <div className="relative min-h-screen bg-canvas text-ink antialiased">
        <div className="relative z-10">
          <Navbar />
          <main>
            <CampaignSetupView sampleRunId={route.sampleRunId} onBack={goHome} />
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
