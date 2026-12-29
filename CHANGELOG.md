# [1.73.0](https://github.com/punya199/demo-app-backend/compare/v1.72.1...v1.73.0) (2026-12-29)


### New

* let a late payment count toward an earlier oil-sale round ([7362d68](https://github.com/punya199/demo-app-backend/commit/7362d685cc348bbd6e527867fcee0b267c897bc2))

## [1.72.1](https://github.com/punya199/demo-app-backend/compare/v1.72.0...v1.72.1) (2026-12-24)


### Fix

* return the nickname from GET /users/:userId so the detail page shows the display name ([4ad3fb5](https://github.com/punya199/demo-app-backend/commit/4ad3fb543aaa4ee5cf0113e60386c351be507cce))

# [1.72.0](https://github.com/punya199/demo-app-backend/compare/v1.71.1...v1.72.0) (2026-12-24)


### New

* record latest_sign_in_at on every successful sign-in ([ae3ae4f](https://github.com/punya199/demo-app-backend/commit/ae3ae4f59eb7c888622ba3e4285c039932f66d94))

## [1.71.1](https://github.com/punya199/demo-app-backend/compare/v1.71.0...v1.71.1) (2026-12-24)


### Fix

* scope house rent get and list to member house rents unless super admin ([3630e84](https://github.com/punya199/demo-app-backend/commit/3630e84c4dcadd032517dfe1eebd0db35354d872))

# [1.71.0](https://github.com/punya199/demo-app-backend/compare/v1.70.1...v1.71.0) (2026-12-16)


### New

* save the ledger profit ratio and stop ledger writes from clobbering each other ([cdeec88](https://github.com/punya199/demo-app-backend/commit/cdeec8838d3ffb10623978273d4680748f3a315b))

## [1.70.1](https://github.com/punya199/demo-app-backend/compare/v1.70.0...v1.70.1) (2026-12-16)


### Fix

* require auth on previously public bill, house-rent, permission and user read routes ([85aac7a](https://github.com/punya199/demo-app-backend/commit/85aac7af7cb9d1500163a22fed9559ededa8877a))

# [1.70.0](https://github.com/punya199/demo-app-backend/compare/v1.69.0...v1.70.0) (2026-12-16)


### New

* paginate house-rent list with optional page and limit ([2c35aa7](https://github.com/punya199/demo-app-backend/commit/2c35aa78f1e2eb0649ceb67995a507d8badd76bf))
* super admin password reset link ([d24bead](https://github.com/punya199/demo-app-backend/commit/d24bead84a28f7fd4ad0b79f2ebede9a76e6a7ff))

### Update

* hash passwords with argon2id instead of bcrypt ([fd52858](https://github.com/punya199/demo-app-backend/commit/fd528584968ee67cc9f1edc2ed91cbf0b35c9f36))

# [1.69.0](https://github.com/punya199/demo-app-backend/compare/v1.68.0...v1.69.0) (2026-12-02)


### Fix

* add missing descriptions to JWT refresh settings in app-config ([03c5d89](https://github.com/punya199/demo-app-backend/commit/03c5d8959033f97d44b302404c3477eb74579ca1))
* bump Node to 22.23.5 (#70) ([1878c23](https://github.com/punya199/demo-app-backend/commit/1878c23a19b63f58946c2fdcd4b0d4615fbd4a18)), closes [#70](https://github.com/punya199/demo-app-backend/issues/70)

### Update

* prettify server startup log message (#71) ([1e38553](https://github.com/punya199/demo-app-backend/commit/1e38553ae1817b9e6e7406c4bce86e0578fa2c95)), closes [#71](https://github.com/punya199/demo-app-backend/issues/71)

# [1.68.0](https://github.com/punya199/demo-app-backend/compare/v1.67.0...v1.68.0) (2026-12-02)


### New

* LINE LIFF sign-in and linking ([7033ba8](https://github.com/punya199/demo-app-backend/commit/7033ba86ecef898df41f475b31a8a023cf04801a))

# [1.67.0](https://github.com/punya199/demo-app-backend/compare/v1.66.0...v1.67.0) (2026-12-02)


### New

* LINE sign-in and account linking ([48ebdde](https://github.com/punya199/demo-app-backend/commit/48ebdde8de4a2c20c07ba75ad12e72ad539ec794))

### Update

* note the Cloud Run project in CLAUDE.md ([f41923f](https://github.com/punya199/demo-app-backend/commit/f41923f456de7c1220de01e586e53edc6c681fbc))

# [1.66.0](https://github.com/punya199/demo-app-backend/compare/v1.65.1...v1.66.0) (2026-12-02)


### New

* add AUTH_GOOGLE_ENABLED switch and define app-config defaults in the Zod schema ([decbc2f](https://github.com/punya199/demo-app-backend/commit/decbc2ff27992f3f3ab463ed6ad906c575f79602))
* move password-login and Google auto-create switches to DB-backed app config ([cf8857a](https://github.com/punya199/demo-app-backend/commit/cf8857a41dfe53c36932604c976d0b48773bea4c))

## [1.65.1](https://github.com/punya199/demo-app-backend/compare/v1.65.0...v1.65.1) (2026-12-02)


### Fix

* clear remaining unsafe-argument lint warnings in specs ([360cf72](https://github.com/punya199/demo-app-backend/commit/360cf72f94247ec2eda50283763bdc2da86a04f5))
* remove any-typed lint errors in house-rent and attachment specs ([22bce2e](https://github.com/punya199/demo-app-backend/commit/22bce2ef5fb0284aaca2e82895a55ff27ea070ed))

# [1.65.0](https://github.com/punya199/demo-app-backend/compare/v1.64.1...v1.65.0) (2026-12-02)


### Fix

* harden Google auto-create and break-glass login after review ([0702e2b](https://github.com/punya199/demo-app-backend/commit/0702e2bc27c9dccccec64001b28a5c9f83158f3e))

### New

* auto-create a user on first Google sign-in ([13e9bc6](https://github.com/punya199/demo-app-backend/commit/13e9bc6bca7e2b2baa475d25a54dcdd2181c529a))
* disable password login by env with super admin break-glass ([7aebe75](https://github.com/punya199/demo-app-backend/commit/7aebe758ebdc901e7a1ca145598768bc0ad551ab))
* public auth config endpoint and cutover env switches ([08f1cc8](https://github.com/punya199/demo-app-backend/commit/08f1cc80957a4e74d029bb68c290a548673c1a32))

### Update

* remove the user register endpoint ([a492c39](https://github.com/punya199/demo-app-backend/commit/a492c39d0161bd1a74b958626eb789c9a0dff0c3))

## [1.64.1](https://github.com/punya199/demo-app-backend/compare/v1.64.0...v1.64.1) (2026-12-02)


### Fix

* redact cookies and Google id tokens from pino request logs ([dafeec9](https://github.com/punya199/demo-app-backend/commit/dafeec9ab0d1e5318931fa1ad4cd6efe00474dd3))

# [1.64.0](https://github.com/punya199/demo-app-backend/compare/v1.63.0...v1.64.0) (2026-12-02)


### New

* add a user nickname with an endpoint to change it ([f9392c6](https://github.com/punya199/demo-app-backend/commit/f9392c6f83276d38bde833a527ba961841aa2a7d))

# [1.63.0](https://github.com/punya199/demo-app-backend/compare/v1.62.1...v1.63.0) (2026-12-02)


### New

* show linked Google account on the users list ([08191a7](https://github.com/punya199/demo-app-backend/commit/08191a700b73504189299148e3c72c7958eb3fca))

## [1.62.1](https://github.com/punya199/demo-app-backend/compare/v1.62.0...v1.62.1) (2026-12-02)


### Fix

* run the JWT guard before the rate limit on Google link routes ([3edbd41](https://github.com/punya199/demo-app-backend/commit/3edbd419becf3300e6a165257d6ac9ee04670c38))

# [1.62.0](https://github.com/punya199/demo-app-backend/compare/v1.61.0...v1.62.0) (2026-12-02)


### New

* link and unlink a Google account for the logged-in user ([8803397](https://github.com/punya199/demo-app-backend/commit/88033974e5e58902b429e96b28e284e3aa6e6afe))
* sign in with a linked Google account ([ac796c5](https://github.com/punya199/demo-app-backend/commit/ac796c53ac5c7558b550ab1c6c9f8f2a672bb65f))
* verify Google ID tokens against client id and workspace domain ([4764222](https://github.com/punya199/demo-app-backend/commit/4764222bb0aac3c2012debad68e06cdabf4561c9))

### Update

* allow any verified Google account, drop the domain restriction ([076284d](https://github.com/punya199/demo-app-backend/commit/076284dab6cdaa85e7bf1fafd5afa06400c967ee))
* document Google sign-in and trust proxy env vars ([0c642dc](https://github.com/punya199/demo-app-backend/commit/0c642dc047438197991a73aae9528ccdca910f72))
* restrict user registration to super admins and add unlinked count ([9902201](https://github.com/punya199/demo-app-backend/commit/99022010a9ee784e3341a8ab826b1bc883ed582a))

# [1.61.0](https://github.com/punya199/demo-app-backend/compare/v1.60.3...v1.61.0) (2026-12-02)


### Update

* cache the attachment file redirect privately for 4 minutes ([5511d9e](https://github.com/punya199/demo-app-backend/commit/5511d9e1fee0de8c900e733e8547a01be2b05e1e))

## [1.60.3](https://github.com/punya199/demo-app-backend/compare/v1.60.2...v1.60.3) (2026-12-02)


### Fix

* serve attachments with their real content type so PDFs display ([285e57e](https://github.com/punya199/demo-app-backend/commit/285e57e2dec2de4f45b588f933dae0f9fe15b3b0))

## [1.60.2](https://github.com/punya199/demo-app-backend/compare/v1.60.1...v1.60.2) (2026-12-02)


### Fix

* return 404 for missing attachment files and thumbnail images only ([3b7ae03](https://github.com/punya199/demo-app-backend/commit/3b7ae03493eeafa511c8bb8e71cb16d28a4d30e6))

## [1.60.1](https://github.com/punya199/demo-app-backend/compare/v1.60.0...v1.60.1) (2026-12-02)


### Fix

* skip deleted house rents and cap prev-rent options at 10 months ([23e92ab](https://github.com/punya199/demo-app-backend/commit/23e92ab1b58a886712bb09b43841534ef542ee5b))

# [1.60.0](https://github.com/punya199/demo-app-backend/compare/v1.59.0...v1.60.0) (2026-12-02)


### New

* let a house rent reference a month of another house rent to view its files ([b7829fb](https://github.com/punya199/demo-app-backend/commit/b7829fb1f6f4c1d691818616263eab0bff343013))

# [1.59.0](https://github.com/punya199/demo-app-backend/compare/v1.58.0...v1.59.0) (2026-11-13)


### Update

* document the Tower Defense module in CLAUDE.md ([5b13806](https://github.com/punya199/demo-app-backend/commit/5b13806950353cd5a531249debc7b4a223bf6aec))

# [1.58.0](https://github.com/punya199/demo-app-backend/compare/v1.57.0...v1.58.0) (2026-11-13)


### Fix

* log a sanitised exception summary instead of the raw exception (PDPA) ([c5376d9](https://github.com/punya199/demo-app-backend/commit/c5376d9d255143010df98cd300e70d3fe68fc260))
* reject oversized td battle finish bodies at 128 KB before validation ([daacab2](https://github.com/punya199/demo-app-backend/commit/daacab214aaffab308c292fb0118825eb69608fe))
* replay td battle logs outside the transaction, scope the session lookup to the user and close sessions with invalid logs ([c1a9264](https://github.com/punya199/demo-app-backend/commit/c1a9264222a3af161f26d85562b9f9cdc9f02719))
* serve td profile reads without a transaction or row lock ([40979c9](https://github.com/punya199/demo-app-backend/commit/40979c95b97f292933067ce8f90b7f66fdc8e745))
* share one td rate limiter across routes and evict idle users ([15eaf24](https://github.com/punya199/demo-app-backend/commit/15eaf24f4548ca195e7a04da111202cd21bfed7f))
* td battle result type narrowing so the build passes ([eee87af](https://github.com/punya199/demo-app-backend/commit/eee87af19878b1830e26876f3270cd9fb79232ab))

### New

* partial unique index backstopping one-shot td ledger payouts ([8743c93](https://github.com/punya199/demo-app-backend/commit/8743c937dc1382d8709bfa66944585c8ba1860ef))
* td battle replay verification and coin reward from the replayed result ([838e27a](https://github.com/punya199/demo-app-backend/commit/838e27a6c87b834b80fc031cebc89ba9748bf197))
* td battle start and finish endpoints, battle_session migration and int-spec ([9c273d0](https://github.com/punya199/demo-app-backend/commit/9c273d0bda0695f74890812c6b0e1fe89cc311c6))
* td composite indexes for ledger, battle session and pull queries ([d2dc9b0](https://github.com/punya199/demo-app-backend/commit/d2dc9b0e15b41db60ecc0037e7e2aa2b8e011d29))
* td cores API (core table and migration, first-clear stage cores, equip into 4 slots, ledger-paid promotion, equipped cores snapshotted with the battle session and replayed by the server) ([7cb2bb3](https://github.com/punya199/demo-app-backend/commit/7cb2bb3f5613e90793f982cb11262c6aa26285e4))
* td gacha config, seeded roll and pull planning ([4f55518](https://github.com/punya199/demo-app-backend/commit/4f5551884bb30c3d0eb67bbbe0ff18d18ed9dec8))
* td gacha tables, pull service and endpoints ([c0bbd2e](https://github.com/punya199/demo-app-backend/commit/c0bbd2e4e7eb8a703cefe627450adacf7771e7f8))
* td gear mod upgrade endpoint, battle pool carries mod levels, integration spec (written, not run) ([fab2405](https://github.com/punya199/demo-app-backend/commit/fab2405daea45379cbc93f59b70f9fdbafe47f8b))
* td gear mod upgrade rules, gear_mod table and migration, mods carried in the battle pool ([19cd933](https://github.com/punya199/demo-app-backend/commit/19cd9333d74e14310e1054534b29080e04607a89))
* td goals API (goal_claim table and migration, daily goals, 7-day track, achievements claimed once through the ledger), integration spec written, not run ([f164d6c](https://github.com/punya199/demo-app-backend/commit/f164d6c22c0a496c3f34893c5103be8008fc5131))
* td goals rules (daily goals, 7-day track, achievements as pure plans, one config, UTC day boundary) ([18d7d48](https://github.com/punya199/demo-app-backend/commit/18d7d48316841db0f9afbd66673bd4ba84c0dc4b))
* td hero star-up and pool snapshot integration spec (written, not run) ([ae0cb89](https://github.com/punya199/demo-app-backend/commit/ae0cb8914da799af42cfaa4bba6d5c13c89c1cc0))
* td hero star-up endpoint, battle pool snapshot column and migration ([abeff03](https://github.com/punya199/demo-app-backend/commit/abeff0389b9df9f0894598207a1132a536c4fb3e))
* td hero star-up rules and owned-hero battle pool, replay uses the stored snapshot ([1494b53](https://github.com/punya199/demo-app-backend/commit/1494b538af4e07a335e9a1671433673ef23f03eb))
* td lazy energy regeneration ([2038e6b](https://github.com/punya199/demo-app-backend/commit/2038e6be21da0c9ba70eff81b4cd2516ae5f24c9))
* td relics API (relic table and migration, ledger-paid unlock for the matching hero and core element, unlocked relics snapshotted with the battle session and replayed) ([6c8fc1e](https://github.com/punya199/demo-app-backend/commit/6c8fc1eded1aff99f26e88ffaf1256ff796c1d29))
* td replay uses the session stage and reports HQ health and stars ([e4bcee9](https://github.com/punya199/demo-app-backend/commit/e4bcee9b91565912e73f0ebc33a7b9043117d21e))
* td schema migration, player profile and energy endpoint ([4b92554](https://github.com/punya199/demo-app-backend/commit/4b92554054f963b5c9c2736f91e269bfe3f362a3))
* td stage rules (stars from replayed HQ health, unlock chain, first-clear gems plan) ([027b18b](https://github.com/punya199/demo-app-backend/commit/027b18b3abaef7eee69f790ea7d8c5b4daef2d9c))
* td stages API (stage_progress table and migration, battle start takes a stage id, first-clear gems through the ledger, GET /td/stages), integration spec written, not run ([f44b788](https://github.com/punya199/demo-app-backend/commit/f44b7888fc17b75ab5766bbf80c4be5a05ba430b))
* td sweep API (3-star stage, energy spent, coins and shards paid via ledger, no gems) ([4b65586](https://github.com/punya199/demo-app-backend/commit/4b6558638ba15a8ce8beb0b25df692a08dad4334))
* td-sim synced copy and golden smoke test ([77b86a0](https://github.com/punya199/demo-app-backend/commit/77b86a042e7f0161063d8a606a11afb3ddf5b6db))

### Update

* eslint ignores the synced td-sim copy ([4cbe773](https://github.com/punya199/demo-app-backend/commit/4cbe773b6b4be5bafb67d9c8946354ae84c5e472))
* format td battle service ([8e101d8](https://github.com/punya199/demo-app-backend/commit/8e101d818fa79520031d187ba43cb82df26eea1e))
* resync td-sim (boss leak loses, replay input and draft-tick caps, merge needs equal mod) and align DTO limits ([dddbe16](https://github.com/punya199/demo-app-backend/commit/dddbe162feaf3b1dd47ceefe3af378cddfc728b9))
* resync td-sim copy (fullCooldown export) ([fd80b9c](https://github.com/punya199/demo-app-backend/commit/fd80b9c06f12a15c8bfd60cc103bb35c2b7c9fa4))
* resync td-sim copy (gear mod level); golden hash now e2675163 ([e226fce](https://github.com/punya199/demo-app-backend/commit/e226fced2333d3ccefe2244a0b7809a7fef1b2ce))
* resync td-sim copy (stages; golden hash now 90918d58) ([f28e9fa](https://github.com/punya199/demo-app-backend/commit/f28e9fa8d3490545de1ff3b9f390e0e1a1c2414c))
* resync td-sim copy with the frontend (hero pool, stars); golden hash now bbe1c4eb ([a39284a](https://github.com/punya199/demo-app-backend/commit/a39284ad2d8af7ddefb1c1410e33190fd5a89cc8))
* resync td-sim copy with the frontend (rounds, boss, skills, draft); golden hash now 6d77f6ed ([edd41c5](https://github.com/punya199/demo-app-backend/commit/edd41c564572ea3032fc2263c897be7c2994a4ab))
* sync td-sim elements and cores into the backend copy, golden hashes checked here too ([4877f46](https://github.com/punya199/demo-app-backend/commit/4877f46bfd0174b8f34d8c2f89181ce6e77c0eef))
* sync td-sim relics into the backend copy, golden hashes rebaselined ([deba978](https://github.com/punya199/demo-app-backend/commit/deba9785b63972422ad3e72b01491797c5ae5533))

# [1.57.0](https://github.com/punya199/demo-app-backend/compare/v1.56.0...v1.57.0) (2026-11-11)


### New

* pet market to buy and sell perfect+ pets for gems ([2073a1c](https://github.com/punya199/demo-app-backend/commit/2073a1c09c90c6a8218f5f91564ed1bb691a8b90))

### Update

* fixed market error messages so the app can translate them ([159abe0](https://github.com/punya199/demo-app-backend/commit/159abe0b272aac253a005fd5ceb7f8e82d423baf))

# [1.56.0](https://github.com/punya199/demo-app-backend/compare/v1.55.0...v1.56.0) (2026-11-11)


### Update

* rebalance PvP NPC arena strength for geared players (#51) ([34ff533](https://github.com/punya199/demo-app-backend/commit/34ff5333b0966e21c71e3707994cf34f9faeb62d)), closes [#51](https://github.com/punya199/demo-app-backend/issues/51)

# [1.55.0](https://github.com/punya199/demo-app-backend/compare/v1.54.0...v1.55.0) (2026-11-11)


### New

* add optional quantity (1-10) to shop buy, buy-box and buy-material ([04839b6](https://github.com/punya199/demo-app-backend/commit/04839b6d2c54e6d778c64753bd685277cb3ca70b))

# [1.54.0](https://github.com/punya199/demo-app-backend/compare/v1.53.1...v1.54.0) (2026-11-11)


### Update

* run furniture crafts in their own queue, apart from equipment crafts ([f6c5ce0](https://github.com/punya199/demo-app-backend/commit/f6c5ce0118e6f7f072696ce44cea3be591dacadf))

## [1.53.1](https://github.com/punya199/demo-app-backend/compare/v1.53.0...v1.53.1) (2026-11-11)


### Fix

* add tests for taking First Strike off a saved passive tree ([a158fa7](https://github.com/punya199/demo-app-backend/commit/a158fa7a3101de7f951d37ef758d2f8b9a42e9c7))
* let merged Fused pets play PvP and be set as support units ([cd87b6a](https://github.com/punya199/demo-app-backend/commit/cd87b6a1deb5c4f1b469af727dbb6915957e4afa))

# [1.53.0](https://github.com/punya199/demo-app-backend/compare/v1.52.0...v1.53.0) (2026-11-09)


### New

* Farm furniture that stretches the care timers, crafted tiers, no craft skip ([e286892](https://github.com/punya199/demo-app-backend/commit/e2868920532ec3cf89dd2f9821c8534f84868c72))

# [1.52.0](https://github.com/punya199/demo-app-backend/compare/v1.51.0...v1.52.0) (2026-11-09)


### New

* open cross-element merging and give the 13 hybrid fused forms their pixel art ([10347b4](https://github.com/punya199/demo-app-backend/commit/10347b4d67e966ea4efbfc848af1356f049321a3))

# [1.51.0](https://github.com/punya199/demo-app-backend/compare/v1.50.0...v1.51.0) (2026-11-09)


### Update

* scale skill strength by the stage of its form and give every Fused form its own skill ([aa5a08a](https://github.com/punya199/demo-app-backend/commit/aa5a08a040ce30b8ad37291184fd7bd04cc6a139))

# [1.50.0](https://github.com/punya199/demo-app-backend/compare/v1.49.2...v1.50.0) (2026-11-09)


### New

* monthly 28-slot login board ([e2992fe](https://github.com/punya199/demo-app-backend/commit/e2992fea935a8d5b21ac897dd8e294e57a72f030))

## [1.49.2](https://github.com/punya199/demo-app-backend/compare/v1.49.1...v1.49.2) (2026-11-09)


### Fix

* remove arena defense and support unit when their pet dies, merges or goes home ([33e07fd](https://github.com/punya199/demo-app-backend/commit/33e07fdc0cba9dc450926b83e7de99b1023e670c))

## [1.49.1](https://github.com/punya199/demo-app-backend/compare/v1.49.0...v1.49.1) (2026-11-09)


### Fix

* accept weekly season keys in PvP claim and leaderboard (#42) ([db16d04](https://github.com/punya199/demo-app-backend/commit/db16d043101811666b1d66e651222f2e162c6f18)), closes [#42](https://github.com/punya199/demo-app-backend/issues/42)

# [1.49.0](https://github.com/punya199/demo-app-backend/compare/v1.48.0...v1.49.0) (2026-11-08)


### New

* send a sprite id for every monster form, enemy and boss ([7de3b1d](https://github.com/punya199/demo-app-backend/commit/7de3b1d01609ccca90a28fdec0a5587198692484))

### Update

* allow merging only two monsters of the same line for now ([3aae45e](https://github.com/punya199/demo-app-backend/commit/3aae45ef46835588ef598a8534f65b3cd058ad62))
* rename monsters and skills to match the new pixel art ([31e87f2](https://github.com/punya199/demo-app-backend/commit/31e87f226186cd79333e64cbc0e31f2e5bc71645))
* switch the costume system off for now ([85919f1](https://github.com/punya199/demo-app-backend/commit/85919f12cf556b891cf1586e7fc6c6d40cd0f9e9))

# [1.48.0](https://github.com/punya199/demo-app-backend/compare/v1.47.0...v1.48.0) (2026-11-07)


### Update

* add unit tests raising monster module coverage to ~99.9% (#40) ([71deabc](https://github.com/punya199/demo-app-backend/commit/71deabc0147cd1e0f2b38fa7252f8f05f308b894)), closes [#40](https://github.com/punya199/demo-app-backend/issues/40)

# [1.47.0](https://github.com/punya199/demo-app-backend/compare/v1.46.0...v1.47.0) (2026-11-07)


### Update

* reorganize monster module into feature modules and split oversized files (#39) ([4c5af5c](https://github.com/punya199/demo-app-backend/commit/4c5af5ca64786ebf441cf907a19627750b8160f3)), closes [#39](https://github.com/punya199/demo-app-backend/issues/39)

# [1.46.0](https://github.com/punya199/demo-app-backend/compare/v1.45.0...v1.46.0) (2026-11-07)


### New

* return arena-only pet stats (regen, lifesteal, EVA/ACC/RES) from GET /equipment ([29bdf0e](https://github.com/punya199/demo-app-backend/commit/29bdf0ecdc58395515618cdbcc148e6882f6df4c))

# [1.45.0](https://github.com/punya199/demo-app-backend/compare/v1.44.0...v1.45.0) (2026-11-07)


### Update

* write tree and gear regen as % of max HP per second ([ea44689](https://github.com/punya199/demo-app-backend/commit/ea446898c6d00c0ba9bd762e2323fe9a0a9c101f))

# [1.44.0](https://github.com/punya199/demo-app-backend/compare/v1.43.0...v1.44.0) (2026-11-07)


### Update

* make PvP seasons weekly ([dad35af](https://github.com/punya199/demo-app-backend/commit/dad35afb85882a9bc5f8dd24131c11395146185d))

# [1.43.0](https://github.com/punya199/demo-app-backend/compare/v1.42.0...v1.43.0) (2026-11-07)


### Update

* make the world boss much harder ([8a67298](https://github.com/punya199/demo-app-backend/commit/8a67298ead1820601b4c93e40874f2c38d2bbd98))

# [1.42.0](https://github.com/punya199/demo-app-backend/compare/v1.41.0...v1.42.0) (2026-11-06)


### Update

* run integration/e2e tests on a separate throwaway test database ([323536b](https://github.com/punya199/demo-app-backend/commit/323536b87134181691d858af155cd9c67b434ca0))

# [1.41.0](https://github.com/punya199/demo-app-backend/compare/v1.40.0...v1.41.0) (2026-11-06)


### New

* return pet home (กลับดาว) for a Pet Core ([35b4349](https://github.com/punya199/demo-app-backend/commit/35b43496fc75196a03dd4176d4e2103bfebf5efb))

# [1.40.0](https://github.com/punya199/demo-app-backend/compare/v1.39.0...v1.40.0) (2026-11-06)


### New

* show boss stats and skills, add training dummy endpoint ([a163279](https://github.com/punya199/demo-app-backend/commit/a1632796eec5f312324202d018fd8c3fa93a9136))

# [1.39.0](https://github.com/punya199/demo-app-backend/compare/v1.38.0...v1.39.0) (2026-11-05)


### Update

* publish the arena's time limit, defense and damage spread in the wiki ([75dee0f](https://github.com/punya199/demo-app-backend/commit/75dee0fa4b45f8e2d4aae8b7c0dc152db4dd075c))
* publish who fights with skills and the skill delay in the wiki ([d42e94c](https://github.com/punya199/demo-app-backend/commit/d42e94cf0a4bd7c4e52a58bbbc580623d52d111f))

# [1.38.0](https://github.com/punya199/demo-app-backend/compare/v1.37.1...v1.38.0) (2026-11-05)


### New

* add craft materials, their drops and a 200-piece equipment bag ([7643900](https://github.com/punya199/demo-app-backend/commit/7643900f7f2c57b21c6d8947a4474b842befb309))
* add the craft queue with Catalyst pity, skip and claim ([c91fa29](https://github.com/punya199/demo-app-backend/commit/c91fa2989cbd2ccc2a7032c5757cebb18ac67314))
* add the mythic grade, 12 craft sets and their arena effects ([c411672](https://github.com/punya199/demo-app-backend/commit/c411672c231a1b86abb32e20a15f0999eef8293d))

## [1.37.1](https://github.com/punya199/demo-app-backend/compare/v1.37.0...v1.37.1) (2026-11-05)


### Fix

* record the replay of adventure fights again ([52a3e58](https://github.com/punya199/demo-app-backend/commit/52a3e58da3c069ddaf327b6b153c184170735734))

# [1.37.0](https://github.com/punya199/demo-app-backend/compare/v1.36.0...v1.37.0) (2026-11-05)


### New

* replace auto-battle with adventure skip and reset adventure progress ([816c5d6](https://github.com/punya199/demo-app-backend/commit/816c5d64f236853577c1dccfdfea8559e832e10c))
* support arena-native boss-set effects in the engine ([a7abfd6](https://github.com/punya199/demo-app-backend/commit/a7abfd6f4a7e9f085148fa316d47294b6b48af48))

### Update

* rebalance boss sets for the real-time arena ([1ebf4b7](https://github.com/punya199/demo-app-backend/commit/1ebf4b70fdbf2a64651b4691bcf94910e228ec6f))

# [1.36.0](https://github.com/punya199/demo-app-backend/compare/v1.35.0...v1.36.0) (2026-11-05)


### New

* add a local seed script for trying the arena and skills ([1ba2ad7](https://github.com/punya199/demo-app-backend/commit/1ba2ad7610b7dc9e7dfc6cbdc89de47407d0c504))
* bring out seven world bosses in order, each with its own ability ([e15dc2f](https://github.com/punya199/demo-app-backend/commit/e15dc2f875f369d9fde1e345c6af8409b18883cf))
* run adventure fights in the real-time arena with skill loadouts ([51aa118](https://github.com/punya199/demo-app-backend/commit/51aa1186a52a388029706d35c44fbd85e3074369))
* run raid, PvP and world boss fights in the arena ([a02a25d](https://github.com/punya199/demo-app-backend/commit/a02a25d0fae8ad0a48f389d6f947506b0be9a3fc))

# [1.35.0](https://github.com/punya199/demo-app-backend/compare/v1.34.0...v1.35.0) (2026-11-04)


### Fix

* size the full-bag integration tests from EQUIPMENT_CAPACITY ([c1f9f7f](https://github.com/punya199/demo-app-backend/commit/c1f9f7fa955162bb0e65ea4c2a1981f5dcfe2629))

### Update

* sell the common refine stone and stop expeditions paying enhance stones ([0b5406c](https://github.com/punya199/demo-app-backend/commit/0b5406c01cc19d1af64701931219f7e4d0e05e43))

# [1.34.0](https://github.com/punya199/demo-app-backend/compare/v1.33.0...v1.34.0) (2026-11-04)


### New

* add six world bosses, random weekly pick and per-boss mechanics ([67883a3](https://github.com/punya199/demo-app-backend/commit/67883a3cc6c55017b334f6f0da54487f40fc321a))

### Update

* add flat shield and enrage to the team battle engine ([ff23f91](https://github.com/punya199/demo-app-backend/commit/ff23f9194f7f8c269a09574a6c8d9c7383c67422))
* send the world boss element, shield, enrage and set name in its status ([67a1d1b](https://github.com/punya199/demo-app-backend/commit/67a1d1b77af1ac890ebb6157aca0bd6c8e5a9e89))

# [1.33.0](https://github.com/punya199/demo-app-backend/compare/v1.32.0...v1.33.0) (2026-11-04)


### New

* add Claude skills for env vars, release commits and battle golden checks ([d7b316a](https://github.com/punya199/demo-app-backend/commit/d7b316add9f728fe8fa1b01ab3771a78ccbb7f12))
* add shared Claude skill for monster endpoints ([8565d0a](https://github.com/punya199/demo-app-backend/commit/8565d0a7a9f2ae93a614360a2662018fccc60974))

# [1.32.0](https://github.com/punya199/demo-app-backend/compare/v1.31.0...v1.32.0) (2026-11-03)


### Update

* rebalance earth, lightning, holy, dark and shadow line bias ([9563762](https://github.com/punya199/demo-app-backend/commit/956376283f9a2aba2ef24b2d8238947b9d983419))

# [1.31.0](https://github.com/punya199/demo-app-backend/compare/v1.30.0...v1.31.0) (2026-11-03)


### Update

* reduce damage by DEF percentage (DEF/(DEF+40), capped at 75%) ([56f531e](https://github.com/punya199/demo-app-backend/commit/56f531ea459a3dcccd572d08086fac62da6c4c8b))

# [1.30.0](https://github.com/punya199/demo-app-backend/compare/v1.29.0...v1.30.0) (2026-11-03)


### New

* add refine stones to re-roll a secondary stat ([f9afb67](https://github.com/punya199/demo-app-backend/commit/f9afb67fc073ee02de8dbd69c78c35594a578831))

# [1.29.0](https://github.com/punya199/demo-app-backend/compare/v1.28.0...v1.29.0) (2026-11-03)


### Update

* raise equipment bag to 100 and add bulk dismantle ([e93f830](https://github.com/punya199/demo-app-backend/commit/e93f83031146620aa9ed7d1341b5dc5eba16946b))

# [1.28.0](https://github.com/punya199/demo-app-backend/compare/v1.27.0...v1.28.0) (2026-11-03)


### Update

* gate equipment by pet stage and roll set-piece stats ([8edbd18](https://github.com/punya199/demo-app-backend/commit/8edbd1838fd2a24010c83c93e68f56bb7d8ce5cf))

# [1.27.0](https://github.com/punya199/demo-app-backend/compare/v1.26.0...v1.27.0) (2026-11-03)


### New

* save the whole passive tree in one request, and space the nodes out ([a9136ec](https://github.com/punya199/demo-app-backend/commit/a9136ec536e42e191b109158cd635b2d841e2ffd))

# [1.26.0](https://github.com/punya199/demo-app-backend/compare/v1.25.0...v1.26.0) (2026-11-03)


### Update

* passive tree balance (node power scale) and team engine keystone effects ([b315063](https://github.com/punya199/demo-app-backend/commit/b315063fb868632cabcf7bb66f6d7470bffdadb3))

# [1.25.0](https://github.com/punya199/demo-app-backend/compare/v1.24.0...v1.25.0) (2026-11-03)


### Fix

* type the json helper in the keystone effect spec ([f33a792](https://github.com/punya199/demo-app-backend/commit/f33a7925eb6be4511cff4a34547c080b9c163f9e))

### New

* lifesteal, thorns, first strike and no-crit keystone effects in the 1v1 battle engine ([2e3550e](https://github.com/punya199/demo-app-backend/commit/2e3550e635a728390850b97b0a883cb1d59e2be0))
* passive masteries, ascendancy paths and their endpoints ([6710b92](https://github.com/punya199/demo-app-backend/commit/6710b9297487695d1a37721810ff8777c0389111))

# [1.24.0](https://github.com/punya199/demo-app-backend/compare/v1.23.0...v1.24.0) (2026-11-03)


### New

* passive tree v2 with 6 arms, 373 nodes, branch refund and new point sources ([65136d3](https://github.com/punya199/demo-app-backend/commit/65136d32fb1b95c4c49ab3f10239c425a6e35ca5))
* weekly quests, quest gem rewards and daily login streak ([1f23454](https://github.com/punya199/demo-app-backend/commit/1f23454e4a014e6acc78926f1e2691c2080e040c))

# [1.23.0](https://github.com/punya199/demo-app-backend/compare/v1.22.0...v1.23.0) (2026-11-01)


### New

* item grade sub-stat counts and special options for equipment ([5e11aad](https://github.com/punya199/demo-app-backend/commit/5e11aad4ed343e51e85a4c34896c45ee494ff273))

# [1.22.0](https://github.com/punya199/demo-app-backend/compare/v1.21.1...v1.22.0) (2026-11-01)


### New

* add adventure stamina, evolution path and one-pet-per-piece gear ([d94fed5](https://github.com/punya199/demo-app-backend/commit/d94fed5f66e36a108854738633c23807724ab9f6))

## [1.21.1](https://github.com/punya199/demo-app-backend/compare/v1.21.0...v1.21.1) (2026-11-01)


### Fix

* keep pet slot order stable when selecting a pet ([91fcaa7](https://github.com/punya199/demo-app-backend/commit/91fcaa72f55431f7726b2f43a41dc0e7ce35423a))

# [1.21.0](https://github.com/punya199/demo-app-backend/compare/v1.20.0...v1.21.0) (2026-11-01)


### New

* add costume shop ([0841be8](https://github.com/punya199/demo-app-backend/commit/0841be85b3c2c9597fec55069b3b547d0009de65))
* equip gear per pet ([8a6143a](https://github.com/punya199/demo-app-backend/commit/8a6143a7459658878344dc11b8add32f0be5998e))
* rename pets ([e7ca379](https://github.com/punya199/demo-app-backend/commit/e7ca379b26dee1ac47e50c3b19ff5d9def65e06e))
* show set piece counts and set bonus details on gear ([170bfe7](https://github.com/punya199/demo-app-backend/commit/170bfe727d340b47547db0bc289fd4b5af3100e3))

# [1.20.0](https://github.com/punya199/demo-app-backend/compare/v1.19.0...v1.20.0) (2026-11-01)


### New

* add Earth and Lightning elements with a five-element chart ([8f0b688](https://github.com/punya199/demo-app-backend/commit/8f0b688ef8b8f86d2a3d56966a3e1312f3ce8d73))
* add Holy, Dark and Shadow elements with rare eggs, raid bosses and merge groups ([440a346](https://github.com/punya199/demo-app-backend/commit/440a3464aba023d9c1873cc819858af1d08fb32e))
* add passive tree, ultimate merge and in-place enhance of worn gear ([c0e5244](https://github.com/punya199/demo-app-backend/commit/c0e524499465da7d97c1f3c8bfbc4b2a57e85874))
* add random pet potential with min/max per stat, crit rate, crit damage and evasion ([424b5e6](https://github.com/punya199/demo-app-backend/commit/424b5e6f084d977cc6ad6f4b7b5178bd9f3aa0b3))
* raise up to 4 monsters, remove stamina, add alt evolutions and boss reset windows ([e8d2cac](https://github.com/punya199/demo-app-backend/commit/e8d2cac7959ac9a0f9550797c3b670fb4c04289b))

# [1.19.0](https://github.com/punya199/demo-app-backend/compare/v1.18.0...v1.19.0) (2026-10-31)


### New

* add profiles, friends, support units and rental in the World Boss (phase 5c) ([7e154bd](https://github.com/punya199/demo-app-backend/commit/7e154bd1e53059fc591cda8c0a6d4fc40d2abc5f))
* add World Boss with a team battle engine (phase 5b) ([9093eb9](https://github.com/punya199/demo-app-backend/commit/9093eb927fa078d25bd38ca8bb83dab8a761b9ea))

# [1.18.0](https://github.com/punya199/demo-app-backend/compare/v1.17.0...v1.18.0) (2026-10-31)


### New

* add boss sets with battle effects and solo Boss Raid (phase 5a) ([353479b](https://github.com/punya199/demo-app-backend/commit/353479bfc908e288426706638630e0e0a7d07b43))
* add integration specs for monster economy, equipment and PvP ([cc60cac](https://github.com/punya199/demo-app-backend/commit/cc60cac73cd0c088b97856d10b43b15ddd00bc85))

# [1.17.0](https://github.com/punya199/demo-app-backend/compare/v1.16.0...v1.17.0) (2026-10-31)


### New

* add async PvP arena with ELO, seasons and stamina auto recovery (phase 4) ([33a16c5](https://github.com/punya199/demo-app-backend/commit/33a16c5a11150e5cf9a42b9900607f523e11c1d1))

# [1.16.0](https://github.com/punya199/demo-app-backend/compare/v1.15.0...v1.16.0) (2026-10-31)


### New

* add monster equipment, enhancing and enhance stones (phase 3) ([ecb23e1](https://github.com/punya199/demo-app-backend/commit/ecb23e1414ad81c7a77f03d015dd16ad9c1f6d75))

### Update

* bump Node to 22.23.4 in Dockerfile and .nvmrc ([3bdc687](https://github.com/punya199/demo-app-backend/commit/3bdc687b09e433efa2c42b9808b2f958cfb21a52))

# [1.15.0](https://github.com/punya199/demo-app-backend/compare/v1.14.0...v1.15.0) (2026-10-31)


### New

* add monster inventory, daily quests and idle modes (phase 2b/2c) ([f960d6a](https://github.com/punya199/demo-app-backend/commit/f960d6a6da626d7ac9ff6b073d9ff518cb39bbdf))

# [1.14.0](https://github.com/punya199/demo-app-backend/compare/v1.13.0...v1.14.0) (2026-10-30)


### New

* add monster adventure battles, coin wallet, shop and Dex ([cb081a0](https://github.com/punya199/demo-app-backend/commit/cb081a01e917f806d1e2694ef4c2fc90a8a0272a))
* add monster stamina, gems, online bonus and guide data ([b6668b3](https://github.com/punya199/demo-app-backend/commit/b6668b35628def98e5d814a6a28bd79893a4db70))

# [1.13.0](https://github.com/punya199/demo-app-backend/compare/v1.12.0...v1.13.0) (2026-10-30)


### New

* add server-authoritative monster V-Pet module ([630f8ba](https://github.com/punya199/demo-app-backend/commit/630f8ba94019dabbbcdd77078df6f44407bfaf36))

# [1.12.0](https://github.com/punya199/demo-app-backend/compare/v1.11.0...v1.12.0) (2026-10-17)


### Update

* transform and validate non-negative numbers in house-rent DTOs ([7732a04](https://github.com/punya199/demo-app-backend/commit/7732a0484e096dbb2e763b89da26fef4446d7f0e))

# [1.11.0](https://github.com/punya199/demo-app-backend/compare/v1.10.1...v1.11.0) (2026-10-17)


### New

* attach files to each house rent month and cover house-rent module with tests ([587bc1e](https://github.com/punya199/demo-app-backend/commit/587bc1e1c471f4529fbf714f116f7fd1e2d4e4a4))

## [1.10.1](https://github.com/punya199/demo-app-backend/compare/v1.10.0...v1.10.1) (2026-10-17)


### Fix

* soft-delete house rent rents/members missing from update list ([04f1bc5](https://github.com/punya199/demo-app-backend/commit/04f1bc5380c3e35e9ca89d5497d2474d5f50cd2d))

# [1.10.0](https://github.com/punya199/demo-app-backend/compare/v1.9.0...v1.10.0) (2026-10-16)


### Update

* require rebasing main onto origin before pushing (CLAUDE.md) ([a527767](https://github.com/punya199/demo-app-backend/commit/a527767e21b9f13dc933c4362bfc32f7a5fdfdac))

# [1.9.0](https://github.com/punya199/demo-app-backend/compare/v1.8.0...v1.9.0) (2026-10-16)


### Update

* shrink Docker image (drop yarn cache, swap googleapis for @googleapis/sheets) ([7032aa6](https://github.com/punya199/demo-app-backend/commit/7032aa6058108e31554e33f439bbc6c13d377613))

# [1.8.0](https://github.com/punya199/demo-app-backend/compare/v1.7.0...v1.8.0) (2026-10-16)


### New

* terminus health check at /api/v1/health with DB, version and third-party status ([2c487e2](https://github.com/punya199/demo-app-backend/commit/2c487e2242ec9813b3c1de50d333c10c9a004f1a))

# [1.7.0](https://github.com/punya199/demo-app-backend/compare/v1.6.0...v1.7.0) (2026-10-16)


### Update

* send X-App-Version header on every handled response ([853c79d](https://github.com/punya199/demo-app-backend/commit/853c79d2feeb253c22a52ef0a71bf87a2f0d803f))

# [1.6.0](https://github.com/punya199/demo-app-backend/compare/v1.5.0...v1.6.0) (2026-10-16)


### Update

* serve routes under /api with URI versioning (v1) ([e8252fa](https://github.com/punya199/demo-app-backend/commit/e8252fae783cf5885506ca178f435f3050fe46d4))

# [1.5.0](https://github.com/punya199/demo-app-backend/compare/v1.4.1...v1.5.0) (2026-10-16)


### New

* Add serverless migration specification and issues ([1854ddf](https://github.com/punya199/demo-app-backend/commit/1854ddfc4001bd35a18190e9330ec09e79bf32ac))
* deploy backend to Cloud Run from the release workflow ([d0a4cf5](https://github.com/punya199/demo-app-backend/commit/d0a4cf5d167640d569622e7ab14023e758e2ab72))

### Update

* put login state behind a KvStore seam (still Redis) ([8d35a41](https://github.com/punya199/demo-app-backend/commit/8d35a413ec5f016eea7e4dd634058123e717acaf))
* store login state in Postgres and remove Redis ([7e6a859](https://github.com/punya199/demo-app-backend/commit/7e6a859a532be131fb0e5e5c4cab05514ab977fa))

## [1.4.1](https://github.com/punya199/demo-app-backend/compare/v1.4.0...v1.4.1) (2026-09-26)


### Chore

* remove dead commented-out code in attachment file route ([3a5e4b7](https://github.com/punya199/demo-app-backend/commit/3a5e4b7d1433d55b12c36d424e516983326e382f))

### Docs

* document commit-tag requirement for semantic-release/docker-build ([37403f0](https://github.com/punya199/demo-app-backend/commit/37403f03f558f11f1a25f2c09a53af13daf63bce))

### Fix

* correct CORS config to expose X-App-Version and fix wildcard+credentials conflict ([5ff5526](https://github.com/punya199/demo-app-backend/commit/5ff552689223ddedf11d68f8d94db6c74605969c))

# [1.4.0](https://github.com/punya199/demo-app-backend/compare/v1.3.0...v1.4.0) (2026-09-26)


### New

* accept a backup code at 2FA verify when TOTP is unavailable (ticket 5/7) ([32a9131](https://github.com/punya199/demo-app-backend/commit/32a9131cc84333f476ea0d38d5393b85a2413ca8))
* add TOTP 2FA schema, encryption helper, and spec (ticket 1/7) ([9a68205](https://github.com/punya199/demo-app-backend/commit/9a68205992c279b904ed27f216954f3b0ef404bb))
* add TOTP enrollment start/confirm endpoints (ticket 2/7) ([2d30a95](https://github.com/punya199/demo-app-backend/commit/2d30a9568c9118e0630c1d5c10d52bd6ce9bae73))
* allow PDF attachment uploads, make max file size configurable ([81a1c54](https://github.com/punya199/demo-app-backend/commit/81a1c5417b90370ab05a2eed6d8118ac1ed0f90e))
* let users disable 2FA with a valid TOTP code (ticket 7/7) ([780a97b](https://github.com/punya199/demo-app-backend/commit/780a97bd112351065962b9afffa4f12503107152))
* rate-limit wrong 2FA verify attempts (ticket 6/7) ([38335a9](https://github.com/punya199/demo-app-backend/commit/38335a9734c9f4905d828c1daf721fa1e82ae04b))
* remember trusted devices for 30 days after 2FA (ticket 4/7) ([a8a1313](https://github.com/punya199/demo-app-backend/commit/a8a13131578e6f3258ec237a99ddd797a5d996fb))
* require TOTP code to complete login when 2FA is enabled (ticket 3/7) ([a494374](https://github.com/punya199/demo-app-backend/commit/a4943744e83f8ee817661bd0bdc3af0d253d161e))

# [1.3.0](https://github.com/punya199/demo-app-backend/compare/v1.2.1...v1.3.0) (2026-09-18)


### Chore

* add e2e regression test for the ValidationPipe transform fix ([3ea14f7](https://github.com/punya199/demo-app-backend/commit/3ea14f78195b6b74ea42467f6846f80506e96f99))

### Update

* read CLS userId from the accessToken cookie instead of the Authorization header ([30941b8](https://github.com/punya199/demo-app-backend/commit/30941b80ba7d5a1d8527146e986582b208f10448))

## [1.2.1](https://github.com/punya199/demo-app-backend/compare/v1.2.0...v1.2.1) (2026-09-18)


### Fix

* enable ValidationPipe transform so DTO @Type() coercion runs ([f4dd464](https://github.com/punya199/demo-app-backend/commit/f4dd4645cbcdfed25bf4ec0698999fde5fbc4a4d))

# [1.2.0](https://github.com/punya199/demo-app-backend/compare/v1.1.1...v1.2.0) (2026-09-18)


### Update

* add postgres and redis services to docker-compose ([022c71e](https://github.com/punya199/demo-app-backend/commit/022c71e04b9100f7395cd538f4200905f66b349d))

## [1.1.1](https://github.com/punya199/demo-app-backend/compare/v1.1.0...v1.1.1) (2026-09-18)


### Fix

* document the ESLint commit-message tag format ([cc9fdde](https://github.com/punya199/demo-app-backend/commit/cc9fdde5207ae4d5629d12767cfd11c71295898b))

## [1.0.20](https://github.com/punya199/demo-app-backend/compare/v1.0.19...v1.0.20) (2026-08-29)


### Fix

* Remove hardcoded ledger fallback data, rename live tab to "main" ([28f43bd](https://github.com/punya199/demo-app-backend/commit/28f43bd1bdbbfe4bb812e7a7a0ca0de3c154a227))

## [1.0.19](https://github.com/punya199/demo-app-backend/compare/v1.0.18...v1.0.19) (2026-08-26)


### Fix

* Enable graceful application shutdown ([0fe0505](https://github.com/punya199/demo-app-backend/commit/0fe0505297a986fcfc825f4a0a1a99d3fc0b218c))

### Refactor

* Use direct entity imports for all environments ([b07b01f](https://github.com/punya199/demo-app-backend/commit/b07b01f21e7feb65a1ad1b0e40713cc9894dca81))

## [1.0.18](https://github.com/punya199/demo-app-backend/compare/v1.0.17...v1.0.18) (2026-08-26)


### Fix

* Read GOOGLE_SHEETS_PRIVATE_KEY from file instead of env var ([9ecb7c9](https://github.com/punya199/demo-app-backend/commit/9ecb7c979bdef2aac51436ada3ed249f069fb2d4))

## [1.0.17](https://github.com/punya199/demo-app-backend/compare/v1.0.16...v1.0.17) (2026-08-25)


### Fix

* Remove throwaway 'test' account from paojiao-ledger allowlist ([fe4e23e](https://github.com/punya199/demo-app-backend/commit/fe4e23e394eb1a0020ff65a68816aef80471c67d))

## [1.0.16](https://github.com/punya199/demo-app-backend/compare/v1.0.15...v1.0.16) (2026-08-24)


### Fix

* Add edit/delete endpoints for paojiao-ledger wages and edit for withdrawals ([014baeb](https://github.com/punya199/demo-app-backend/commit/014baeb7d35d3deccb787cf6a4a60bdc01dad6b4))

## [1.0.15](https://github.com/punya199/demo-app-backend/compare/v1.0.14...v1.0.15) (2026-08-22)


### Fix

* Add withdrawal endpoint for paojiao-ledger ([166d371](https://github.com/punya199/demo-app-backend/commit/166d3713e36a193aab9f02cd7ae905f7cdc3896d))

## [1.0.14](https://github.com/punya199/demo-app-backend/compare/v1.0.13...v1.0.14) (2026-08-22)


### Fix

* Log before/after values on every paojiao-ledger sheet write ([677ca7c](https://github.com/punya199/demo-app-backend/commit/677ca7ce1fd311ccae4e18a3b423428c2d696c93))

## [1.0.13](https://github.com/punya199/demo-app-backend/compare/v1.0.12...v1.0.13) (2026-08-21)


### Fix

* Auto round-closing, server-backed item categories, and date-based row reordering for paojiao-ledger ([cf0989b](https://github.com/punya199/demo-app-backend/commit/cf0989b2f12d80635e0a3d8b28589b93e4dccd7e))

## [1.0.12](https://github.com/punya199/demo-app-backend/compare/v1.0.11...v1.0.12) (2026-08-20)


### Fix

* Add edit/delete endpoints for paojiao-ledger entries ([c0ef37e](https://github.com/punya199/demo-app-backend/commit/c0ef37eaa8816fe1b0b080f2862f8845a0f20e37))
* Add Google Sheets read/write for paojiao-ledger (Phase B) ([567fc58](https://github.com/punya199/demo-app-backend/commit/567fc5897fabea0c7f21fbeaaa0f7bab4bc1b3f5))
* Correct row-shifting bug in paojiao-ledger writes, auto-read opening balance ([8dc6582](https://github.com/punya199/demo-app-backend/commit/8dc6582a1223a6643187ae4227a203f0310f7b7a))

## [1.0.11](https://github.com/punya199/demo-app-backend/compare/v1.0.10...v1.0.11) (2026-08-19)


### Fix

* Add paojiao-ledger module with username-based access control ([84c20e0](https://github.com/punya199/demo-app-backend/commit/84c20e0bbf8a72910f9b99bc5148a1d46b7111d8))

## [1.0.10](https://github.com/punya199/demo-app-backend/compare/v1.0.9...v1.0.10) (2026-08-17)


### Fix

* Rename docker image tag to demo-app-backend ([5190033](https://github.com/punya199/demo-app-backend/commit/51900337dcb5d70dc5f8a84cb3460ebaae928c16))

## [1.0.9](https://github.com/punya199/demo-app-backend/compare/v1.0.8...v1.0.9) (2026-08-17)


### Fix

* Bump Node.js version to 22 in docker build workflow ([3261d69](https://github.com/punya199/demo-app-backend/commit/3261d690f097eca04c33a3427c2e765e828f7544))
* Enable main branch and version tag triggers for docker build workflow ([b2abb3e](https://github.com/punya199/demo-app-backend/commit/b2abb3e8994d681646047c4f8e04553c2051217c))

## [1.0.8](https://github.com/punya199/demo-app-backend/compare/v1.0.7...v1.0.8) (2026-08-17)


### Fix

* Add change-password and delete-user endpoints for user management ([7ac4a2d](https://github.com/punya199/demo-app-backend/commit/7ac4a2d033ce43c43c60a986330284a4d4257927))
* Add unit tests for auth/password logic and fix Jest typings ([674655f](https://github.com/punya199/demo-app-backend/commit/674655f98851e79c8c940bcf8e68716a16dbf689))
* Enforce role-based authorization on protected routes ([5568baa](https://github.com/punya199/demo-app-backend/commit/5568baa76b79dd7c816752e751d963677ff2d743))
* Hash user passwords with bcrypt instead of storing plaintext ([c68aa93](https://github.com/punya199/demo-app-backend/commit/c68aa93504d23a9a035e0c124852884daacedd0a))
* Restrict register username to English letters and numbers ([1e66148](https://github.com/punya199/demo-app-backend/commit/1e661482a674cc96a27212f1ee301c2716e4c60e))

## [1.0.7](https://github.com/punya199/demo-app-backend/compare/v1.0.6...v1.0.7) (2025-10-21)


### Fix

* Adds house rent overview endpoint ([6daee4e](https://github.com/punya199/demo-app-backend/commit/6daee4ecdf85d4add57864ef4924fd62c8da90e1))

## [1.0.6](https://github.com/punya199/demo-app-backend/compare/v1.0.5...v1.0.6) (2025-10-21)


### Fix

* Adds endpoints for user house rent data ([05579b1](https://github.com/punya199/demo-app-backend/commit/05579b1b89205b87c7d7486c4b2a2f0d7af39d1d))

## [1.0.5](https://github.com/punya199/demo-app-backend/compare/v1.0.4...v1.0.5) (2025-09-24)


### Fix

* Updates Node.js version to 22.19.0 ([af47b8f](https://github.com/punya199/demo-app-backend/commit/af47b8f5804dda510149255735a1bc17f1611ea6))

## [1.0.4](https://github.com/punya199/demo-app-backend/compare/v1.0.3...v1.0.4) (2025-09-23)


### Fix

* Configures cookie security settings. ([b62363d](https://github.com/punya199/demo-app-backend/commit/b62363d09e5f0b88edded37013c96496c3e3d286))

## [1.0.3](https://github.com/punya199/demo-app-backend/compare/v1.0.2...v1.0.3) (2025-09-23)


### Fix

* Adds "[ci skip]" to release commit message ([f023e18](https://github.com/punya199/demo-app-backend/commit/f023e182f074de162a5e568f78ca46b123ab4a34))
* Adds CI/CD pipeline with Jenkins ([0f16ef5](https://github.com/punya199/demo-app-backend/commit/0f16ef521befce5507f4272c8a7a67f8d6aeabf3))
* Adds linting for CI environments ([e7d45e5](https://github.com/punya199/demo-app-backend/commit/e7d45e555000b7081c959e7b65c2ca3ebf0c7bef))
* Fixes JWT decode method typing ([e88fe3f](https://github.com/punya199/demo-app-backend/commit/e88fe3fae485018eb88c4a257916908bc34b4b63))
* Optimizes Docker image build process ([eb5d776](https://github.com/punya199/demo-app-backend/commit/eb5d776f26d76b61349d71763e39e0f471cbbd14))
* Removes extraneous closing curly brace ([c4ab32b](https://github.com/punya199/demo-app-backend/commit/c4ab32bb1b843e01e91d6ae81a6600ce78dbb4ef))
* Switches trigger from branch to tag on push ([a72bcab](https://github.com/punya199/demo-app-backend/commit/a72bcab314b26a28fe4da305773b5d388ed01207))
* Updates Docker Hub credentials ID ([7a1a226](https://github.com/punya199/demo-app-backend/commit/7a1a226dffe6c39b4b7722158c08a93a0ea31d52))
* Updates Docker registry address ([b29b5b2](https://github.com/punya199/demo-app-backend/commit/b29b5b2f88cbbe9609fa3ecbade381fd2bfb15e2))

## [1.0.2](https://github.com/punya199/demo-app-backend/compare/v1.0.1...v1.0.2) (2025-09-17)


### Fix

* Adds build versioning ([744051a](https://github.com/punya199/demo-app-backend/commit/744051a02d1a3eaea0635e0acdd89e7a698ba9ab))

## [1.0.1](https://github.com/punya199/demo-app-backend/compare/v1.0.0...v1.0.1) (2025-09-17)


### Fix

* Enables build-and-push job dependency on release ([e074c00](https://github.com/punya199/demo-app-backend/commit/e074c00663ba904359660c0b42278a1b3b9d5e09))

# 1.0.0 (2025-09-17)


### Enhance

* Implement thumbnail generation for missing attachments in AttachmentService ([05463c8](https://github.com/punya199/demo-app-backend/commit/05463c8d8fe952cd010ffd5c39aa2486c9932293))

### Fix

* .gitignore and remove package-lock.json ([7fe8cfb](https://github.com/punya199/demo-app-backend/commit/7fe8cfb22b43a1828c651dbc8d6bed1d32a9c5a0))
* add app controller ([0f7d718](https://github.com/punya199/demo-app-backend/commit/0f7d7181a3a0a51016e8a3e24a5b391c45706c16))
* add app controller ([08fafcd](https://github.com/punya199/demo-app-backend/commit/08fafcdb33110d3c2852aefd9339d447a53e269d))
* add health ([6d97bdb](https://github.com/punya199/demo-app-backend/commit/6d97bdbe465c88dc3d472bbb280a00fc41b736ff))
* Adds husky for pre-commit hooks ([2cd1b57](https://github.com/punya199/demo-app-backend/commit/2cd1b57ce30b3f402aedae4f9903caf63aa9b963))
* Adds lint-staged for code formatting ([ab2c0d9](https://github.com/punya199/demo-app-backend/commit/ab2c0d9d90c395549c43090c0ef1e07e73a243b9))
* Adds semantic release dependencies ([9de8680](https://github.com/punya199/demo-app-backend/commit/9de86801c52332b9ae344f3a825f8eb12fe730e2))
* Adds Typescript formatter and returns bill ID ([9687c1b](https://github.com/punya199/demo-app-backend/commit/9687c1b2166fd93699497f27447c7fed70c7a971))
* Adds user permission management feature ([d6fe7bf](https://github.com/punya199/demo-app-backend/commit/d6fe7bf3191392bcd9b8ed62d9d0de331f8b7665))
* application configuration and AWS integration ([6cc24ab](https://github.com/punya199/demo-app-backend/commit/6cc24ab27b21323cd8e9aafd380f0b57966c6557))
* Automates Docker image release and build process ([e069b91](https://github.com/punya199/demo-app-backend/commit/e069b911a0472ceecdba3203a3fbc2afc6879c73))
* Configures semantic-release ([06ce66d](https://github.com/punya199/demo-app-backend/commit/06ce66d1be3bc696ffa80df258e996d56c773c68))
* Enhance house rent management features and database structure ([1655100](https://github.com/punya199/demo-app-backend/commit/165510037509a7a958a45e4764e4377084378895))
* Enhances authentication refresh token flow ([bd2191f](https://github.com/punya199/demo-app-backend/commit/bd2191f13473717bd7d55ddae93ca67ad0328c2a))
* Implement attachment management module for file uploads ([a403689](https://github.com/punya199/demo-app-backend/commit/a403689ab136c441af4a859c6ac078ebcb6c56a5))
* Implement bill deletion feature and enhance bill retrieval order ([8ef478a](https://github.com/punya199/demo-app-backend/commit/8ef478a5d38efdab73f3c60e78bffa0402d0ac2f))
* Implement bill management module with CRUD operations ([b15d8ed](https://github.com/punya199/demo-app-backend/commit/b15d8ed5b986457c6f951923813f7a0073a110f8))
* Implement JWT authentication with Passport in user module ([c7de1a7](https://github.com/punya199/demo-app-backend/commit/c7de1a74b58dd67b74c534da5b6b514cc079ec04))
* Implements permission-based authorization ([ba5699c](https://github.com/punya199/demo-app-backend/commit/ba5699cb7ca2ce3cb25bd9adb538781190926fa4))
* Modify yarn.lock to include new dependencies and remove outdated entries ([7d8defc](https://github.com/punya199/demo-app-backend/commit/7d8defc302bd552a4aed077316f71ab263fcc53c))
* order get list ([6e581a8](https://github.com/punya199/demo-app-backend/commit/6e581a85d8ed7bc773e2356fef1d357d3244a3b4))
* Organize modules and implement bill management features ([9a0d48f](https://github.com/punya199/demo-app-backend/commit/9a0d48f9c6ca9f2ba7d90d947484e5415575f5b3))
* Rename project and add static file serving ([fb12511](https://github.com/punya199/demo-app-backend/commit/fb1251167beaa2f66cdc6d488c5122193d5d2929))
* Replace JwtAuthGuard with AuthUser decorator in house rent controller ([0e038e0](https://github.com/punya199/demo-app-backend/commit/0e038e0d3a761ca0fef3b669211d0e3cf200f032))
* Update migration paths and enhance user role management ([9ffb410](https://github.com/punya199/demo-app-backend/commit/9ffb4106e8229fdc87b7d8cf282ed34ca5d404e2))
* Update nestjs-cls dependency and enhance database configuration ([3f8d824](https://github.com/punya199/demo-app-backend/commit/3f8d8249238fad30b0d7ebd36b5381de7de07f27))
* Update redirect handling in AttachmentController for presigned URLs ([07a1872](https://github.com/punya199/demo-app-backend/commit/07a18728ed39689e7574f75042b61eaa6dd27eaa))
* user role column to use enum type in UserEntity and update migration ([e936ba9](https://github.com/punya199/demo-app-backend/commit/e936ba9b17bf5d20b6820114c66102e307de0c82))

### New

* Initialize NestJS backend project with Docker support and TypeORM configuration ([0803b28](https://github.com/punya199/demo-app-backend/commit/0803b28d29d344857d7c809c873b083a10ecda57))
* Update add table user ([f2e47c9](https://github.com/punya199/demo-app-backend/commit/f2e47c9b586b9ef7d1afe7babd283d49457ed0a3))

### Refactor

* Change EnumUserStatus from constant to enum type ([090ce2b](https://github.com/punya199/demo-app-backend/commit/090ce2b72d0b107fac0bd2f98e06d00b7dcbab3c))
* Rename response variable and structure user response in getMe endpoint ([1cc6204](https://github.com/punya199/demo-app-backend/commit/1cc62044429b375162fc392f29232c791c146ef6))

### Update

* Enhance attachment handling with image processing and role-based access control ([c0d360f](https://github.com/punya199/demo-app-backend/commit/c0d360fc77bfe8364dda1a63e31f0c724925280f))
* Enhance attachment handling with presigned URLs and thumbnail generation ([c0809e8](https://github.com/punya199/demo-app-backend/commit/c0809e8dcde4a2eb9e32330ef1c976cf4001bfd3))
* Implement house rent deletion feature and enhance user role management ([da056ae](https://github.com/punya199/demo-app-backend/commit/da056aec6964e21a96171cbc83728d3b366a82f5))
* Implement permissions management feature ([c729b58](https://github.com/punya199/demo-app-backend/commit/c729b584d16f572251b27fb687adf76da7a32493))
* Integrate JWT configuration and adjust request size limits ([2dec1e1](https://github.com/punya199/demo-app-backend/commit/2dec1e1c040568cfb56150434a016a16dcd8c1af))
* Integrate Redis for user authentication and status management ([31e2f25](https://github.com/punya199/demo-app-backend/commit/31e2f25664c0ce08ceae1efabb96f5b326111919))
* Restrict house rent management endpoints to SUPER_ADMIN role ([7382a76](https://github.com/punya199/demo-app-backend/commit/7382a767c17a6aa775ab2389e02ec7e9a3150bcd))
