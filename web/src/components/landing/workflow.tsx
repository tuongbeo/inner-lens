import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { LandingContent } from "@/content/types";

type WorkflowProps = Pick<LandingContent, "workflowHeading" | "workflow">;

export function Workflow({ workflowHeading, workflow }: WorkflowProps) {
  return (
    <section className="section-block" aria-labelledby="workflow-heading">
      <div className="site-container flex flex-col gap-12">
        <h2
          id="workflow-heading"
          className="reading-measure font-display text-[clamp(2rem,4vw,3rem)] leading-[1.2] tracking-tight"
        >
          {workflowHeading}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {workflow.map((step) => (
            <Card key={step.number}>
              <CardHeader className="gap-4">
                <Badge variant="secondary" className="w-fit">
                  {step.number}
                </Badge>
                <CardTitle className="text-2xl leading-tight">
                  {step.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-7 text-muted-foreground">{step.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
