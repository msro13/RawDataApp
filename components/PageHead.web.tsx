// A page's title and description in the web page's head (the static render
// too, for the App Store listing's links to Privacy and Support). The web
// only: see PageHead.tsx.
import Head from "expo-router/head";
import React from "react";

import type { PageHeadProps } from "./PageHead";

export default function PageHead({ title, description }: PageHeadProps) {
  return (
    <Head>
      <title>{title}</title>
      {description ? <meta name="description" content={description} /> : null}
    </Head>
  );
}
