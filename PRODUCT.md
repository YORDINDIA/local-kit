# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React, Vite, and TypeScript for a static local-first SPA with typed browser workers

## Users

Developers, makers, and general productivity users who need quick file, text, data, design, media, and utility tools without sending files to a service.

## Product Purpose

Provide a free browser toolbox that processes user inputs on the device, requires no account, and gives a clear downloadable result.

## Positioning

The product is local-first. User files stay in the browser, tool state is optional local metadata, and processing does not depend on a backend.

## Operating Context

Users open a tool, paste text or select local files, adjust the available controls, preview the result, and download or copy the result. Users may return to recent tools and favorite tools from the same browser.

## Capabilities and Constraints

- Cover the current Jellykit tool inventory across Images, PDF, Data, Developer, Text, Design, Files, Utilities, Business, Social, Security, and Media.
- No sign-up, account system, file upload endpoint, or cloud processing. Where Cloudflare Web Analytics is enabled for the host, the page loads its script from static.cloudflareinsights.com and sends page-view beacons to cloudflareinsights.com. The Content Security Policy allows no other third-party origin. Tool files and their contents stay in the browser and are not stored, except small preview thumbnails.
- Support local drag and drop, paste, keyboard shortcuts, offline reload after the app is cached, cancellation, and clear failure states.
- Store only local metadata such as favorites, settings, recent file and tool names, and optional thumbnails. Never persist file contents or secrets.
- Ask for camera, microphone, or screen permissions only after a user action.

## Brand Commitments

Use an original brand and visual system. The information architecture may be inspired by the referenced curriculum site, but the interface must not copy either reference site's branding, assets, or exact visual treatment.

## Evidence on Hand

The project starts empty. The current Jellykit site is the feature reference. The current insideout curriculum page is the interaction and information-architecture reference.

## Product Principles

- Local by default.
- Clear input, processing, and output states.
- Keyboard-friendly workflows.
- One shared tool experience across categories.
- Honest limits for browser capabilities and memory.

## Accessibility & Inclusion

Use semantic HTML, visible focus, keyboard navigation, reduced-motion support, readable text sizes, sufficient contrast, and error messages that describe recovery steps.
