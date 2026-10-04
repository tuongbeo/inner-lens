import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { LandingContent, MethodCopy } from "@/content/types";

export interface LinkedMethodCopy extends MethodCopy {
  href: string;
}

interface MethodGridProps {
  heading: LandingContent["methodsHeading"];
  methods: readonly LinkedMethodCopy[];
}

export function MethodGrid({ heading, methods }: MethodGridProps) {
  return (
    <section className="section-block bg-muted/40" aria-labelledby="methods-heading">
      <div className="site-container flex flex-col gap-12">
        <h2
          id="methods-heading"
          className="reading-measure font-display text-[clamp(2rem,4vw,3rem)] leading-[1.2] tracking-tight"
        >
          {heading}
        </h2>
        <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
          {methods.map((method) => (
            <Card key={method.pageKey} className="flex h-full flex-col">
              <CardHeader>
                <CardTitle className="text-2xl leading-tight">
                  {method.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4 text-sm leading-7 text-muted-foreground">
                <p>{method.body}</p>
                {method.boundary ? (
                  <p className="border-l-2 border-accent pl-4 font-medium text-foreground">
                    {method.boundary}
                  </p>
                ) : null}
              </CardContent>
              <CardFooter>
                <Button asChild variant="link" className="min-h-11">
                  <a href={method.href}>
                    {method.linkLabel}
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </a>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
