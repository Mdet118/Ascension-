# Ascension release gates · proposed

All entries are open until evidence exists for the release candidate. Each label identifies the next dependency. Check current console requirements again at submission.

## Both platforms

- [ ] blocked-on-owner Confirm legal publisher, unique title, identifiers, audience, countries and support address.
- [ ] blocked-on-owner Approve all fees before enrolment. Review [commercial research](../research/monetisation.md) and decide whether the first release remains free.
- [ ] free-to-do-now Compare [listing copy](listing.md) to working features. Remove unverified promises.
- [ ] free-to-do-now Review [art concepts](art.md), licences and source credits. Plan actual captures.
- [ ] blocked-on-Claude Build the [bundled native wrapper](../research/capacitor.md), strip debug pages, test lifecycle handling and avoid remote dependencies.
- [ ] blocked-on-Claude Integrate and validate save safety, backup recovery and migration. Decide legacy map support before upgrades.
- [ ] blocked-on-Claude Resolve [Batch 3 gaps](../research/batch3-report.md), test first-hour Common availability, hide unimplemented actions and fix small tap targets.
- [ ] blocked-on-Claude Confirm offline assets against the [web inventory](../wiring/offline.md). Keep native local assets independent of web caches.
- [ ] blocked-on-Claude Audit permissions, SDKs, network traffic, backups and dependencies. Disable telemetry and debug commands.
- [ ] blocked-on-owner Finalise [privacy notice](privacy.md) and [terms](terms.md), remove placeholders and publish accessible support and policy URLs.
- [ ] blocked-on-device Test target phones and tablets, notches, large text, orientation, offline cold launch, interruptions, background resume, update and reinstall.
- [ ] blocked-on-device Measure startup, memory, battery, heat and frame times. Run long sessions and a human music, mute and speech review.
- [ ] blocked-on-device Capture representative unaltered gameplay and replace every placeholder. Check icon masks and splash.

## Google Play

- [ ] blocked-on-owner Verify Play Console account, identity, device requirements and applicable [closed testing criteria](https://support.google.com/googleplay/android-developer/answer/14151465). Recruit eligible testers.
- [ ] blocked-on-Claude Verify target API, build tools, supported architectures, native library compatibility, version code and Android back behaviour.
- [ ] blocked-on-owner Secure the upload key and recovery process, configure Play signing and approve the signed AAB.
- [ ] free-to-do-now Draft listing contact, feature graphic, icon, category, app access, ads declaration, target audience, content rating and [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) responses.
- [ ] blocked-on-device Run internal and required closed tracks, review pre-launch reports, crashes and ANRs.
- [ ] blocked-on-owner Approve actual declarations, obtain production access if required and select rollout and rollback plan.

## App Store

- [ ] blocked-on-owner Confirm developer membership, agreements, team, bundle ID, distribution certificates and signing access.
- [ ] blocked-on-Claude Verify current SDK and Xcode requirements, signing configuration, supported device families and native functionality.
- [ ] free-to-do-now Draft review notes, support details, age questionnaire, export compliance questions, content rights and [privacy disclosures](https://developer.apple.com/app-store/app-privacy-details/).
- [ ] blocked-on-Claude Validate privacy manifests, required-reason APIs, archive and build numbers on the owner's Mac.
- [ ] blocked-on-device Run TestFlight on iPhone and supported iPads. Confirm safe-area controls and review crashes.
- [ ] blocked-on-owner Approve final metadata, screenshots, tax and banking if applicable, select build and [submit for review](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/). Set release timing.
