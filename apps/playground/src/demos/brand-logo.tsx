import { BrandLogo, Text } from "@sorbet/component-library/atoms";
import { Cluster, Stack } from "@sorbet/component-library/layout";

import type { DemoMeta } from "./types.ts";

export function BrandLogoDemo() {
  return (
    <Stack gap={3}>
      <Text tone="muted">
        The loaded theme&apos;s logo, from its brand tokens. Switch to Tidewell, Kestrel or Larkspur to see each
        plan&apos;s generated mark; presets without a brand leave it blank.
      </Text>
      <Cluster align="center">
        <BrandLogo size="sm" />
        <BrandLogo />
        <BrandLogo size="lg" />
        <BrandLogo size="xl" />
        <BrandLogo size="xl" markOnly name="Plan logo" />
      </Cluster>
    </Stack>
  );
}

BrandLogoDemo.demo = { title: "Brand logo", layer: "atoms", order: 12 } satisfies DemoMeta;
