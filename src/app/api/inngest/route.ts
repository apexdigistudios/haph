import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { buyerPipeline } from "@/inngest/buyer-pipeline";

export const runtime = "nodejs";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [buyerPipeline],
});
