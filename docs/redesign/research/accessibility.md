# Mobile accessibility review

Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) sections 1.4.1, 1.4.3, 1.4.4, 2.3.3 and 2.5.5. Target 44 CSS pixels per side (enhanced target), 4.5 to 1 for ordinary text and 3 to 1 for significant interface boundaries. Proposed GUESS sizes are 16 px body and 14 px caption. Test at 200% text size with wrapping and scrollable panels.

Use the [Okabe–Ito colour set](https://cs.colby.edu/courses/S19/cs251/lectures/Lecture02.pdf#page=26) with patterns and owner labels. Test solid chips against their chosen ink. On translucent terrain use opaque label plates and inspect adjacent borders under protan, deutan and tritan simulations. Pairwise colour discrimination is not guaranteed.

Read prefers-reduced-motion and allow an override. Replace shakes and sweeping pans with a persistent static marker. Follow [Apple haptics guidance](https://developer.apple.com/design/human-interface-guidelines/playing-haptics) with optional, distinct feedback for success and failure, always accompanied by a visible cue. Test with sound and vibration disabled. Helper only. No usability study or game-wide compliance claim.
