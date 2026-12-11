# Starbound Adventures: full game build checklist

This is the living end-to-end production checklist. It is not limited to a 100-task batch. Items are marked only when the implementation exists; verification is tracked separately.

Status key:
- [x] Implemented in the repository (not necessarily fully play-tested)
- [ ] Not yet implemented
- [~] Partially implemented or needs further work

## 1. Project foundation and reliability
- [x] Replace the previous text-heavy landing page with a full-screen arcade-style menu over the illustrated game scene, including title, six menu actions, separate Options and Instructions screens, and compact landscape/mobile layouts; physical S25 Ultra visual verification remains outstanding.
- [x] Establish the original 2D side-scrolling platformer direction.
- [x] Establish the ten-world theme and Kairo's original visual identity.
- [x] Fix game initialisation so the first world exists before the first canvas draw.
- [x] Add a Node-based smoke-test harness.
- [x] Run smoke tests in the Android CI workflow before packaging.
- [x] Validate the embedded game JavaScript in CI.
- [ ] Split the monolithic game script into maintainable modules.
- [ ] Add linting and consistent formatting.
- [x] Expand automated regression coverage to 58 test cases, including moving-platform carry/jump release, save recovery, input, portal progression, cross-world generation and the handcrafted Moonlight Forest route, midpoint checkpoint, conservative platform spacing and final reward. Physical gameplay checks remain.
- [ ] Add error reporting and a safe recovery path for runtime failures.

## 2. Player controls and movement
- [x] Add keyboard movement.
- [x] Add on-screen touch movement and jump controls.
- [x] Add double jump.
- [x] Add jump input buffering.
- [x] Add coyote-time jumping.
- [x] Add horizontal acceleration and friction.
- [x] Add fall recovery at the last checkpoint.
- [ ] Tune acceleration, maximum speed and braking through play-testing.
- [x] Add variable jump height based on button hold.
- [ ] Add wall collision and safe edge handling.
- [x] Add vertically moving platforms with player carry physics.
- [ ] Add one-way platform support.
- [x] Add controller/gamepad support (left stick, D-pad and face-button jump).
- [ ] Add remappable controls and left-handed touch layout.
- [x] Constrain ultra-wide phone gameplay to a centred 1.9:1 stage, preserve the designed 16:9 frame on standard screens, and centre narrower landscape screens without cropping; physical testing remains.

## 3. Collision, hazards and physics
- [x] Add platform landing collision.
- [x] Add enemy stomp detection.
- [x] Add spike hazards.
- [x] Add damage invulnerability frames.
- [x] Add knockback after damage.
- [x] Add checkpoint-based fall recovery.
- [~] Add regression coverage for moving-platform carry, damage recovery, enemy patrol bounds and player speed caps; corner/high-speed overlap cases remain.
- [ ] Add breakable platforms.
- [ ] Add crumble/falling platforms.
- [ ] Add moving hazards.
- [ ] Add water/underwater movement rules.
- [ ] Add lava and environmental damage rules.
- [ ] Verify that no generated layout has an impossible jump or unavoidable hazard.

## 4. World and level design
- [x] Create ten named themed worlds.
- [x] Add ten platform layout sequences.
- [x] Add world-specific platform colours.
- [x] Add world-specific background palettes and silhouettes.
- [x] Add ground gaps and pit visuals.
- [x] Add platform checkpoints and visible checkpoint flags.
- [x] Add portal exits and world transitions.
- [x] Handcraft Level 1, Moonlight Forest: 27 authored platforms, three moving platforms, themed enemy encounters, collectibles, treasure chests, a fixed midpoint checkpoint and a final-platform star reward. The other nine worlds remain procedural.
- [ ] Create a difficulty curve for all ten worlds.
- [ ] Add secret routes and optional challenge rooms.
- [ ] Add hidden collectibles and completion rewards.
- [~] Add moving platforms; further vertical traversal sections and level-specific integration remain.
- [x] Add Level 1 start, midpoint checkpoint and final reward pacing; the remaining worlds still need authored pacing.
- [~] Add automated route-spacing and portal-reachability checks for Level 1; physical-device play-testing remains outstanding for all levels.
- [~] Verify Level 1's authored route against conservative jump-spacing limits in automated tests; verify actual playability on a physical device before release.

## 5. Enemies and bosses
- [x] Add three enemy visual/behaviour variants.
- [x] Add patrol movement and variant-specific speeds.
- [x] Add enemy stomp defeat.
- [x] Scale enemy speed modestly with world progression.
- [ ] Add enemy health and hit feedback where appropriate.
- [ ] Add ranged enemy behaviour.
- [ ] Add flying and charging enemy behaviours with clear tells.
- [ ] Add enemy spawn/despawn rules outside the camera.
- [ ] Add at least one original boss per world or a smaller set of memorable world bosses.
- [ ] Add boss arenas, attack phases and vulnerability windows.
- [ ] Add boss health UI and victory sequences.
- [ ] Balance enemy difficulty through repeat play-testing.

## 6. Kairo character and animation
- [x] Draw Kairo as an original canvas character.
- [x] Establish silver-white spiky hair and blue eyes.
- [x] Add navy/electric-blue outfit details and star clasp.
- [x] Add directional facing.
- [x] Add running leg motion.
- [x] Add jump/air electrical accents.
- [x] Add landing squash and dust feedback.
- [ ] Add idle breathing and blinking.
- [ ] Add a complete run cycle with readable foot placement.
- [ ] Add jump ascent, apex, fall and landing poses.
- [ ] Add hurt, shielded, victory and defeat animations.
- [ ] Decide whether to replace vector drawing with a consistent production sprite sheet.
- [ ] Check character silhouette and readability against every world palette.

## 7. Power-ups, collectibles and rewards
- [x] Add coins and stars.
- [x] Add heart pickups.
- [x] Add temporary speed boost.
- [x] Add treasure chests with bonus points and coins.
- [x] Add temporary protective shield.
- [x] Add pickup sounds and visual effects.
- [x] Add a clear on-screen timer/indicator for temporary abilities.
- [ ] Add a balanced inventory or ability selection system if it improves the platformer.
- [ ] Add collectible sets and world completion bonuses.
- [ ] Add costumes/skins for Kairo.
- [ ] Add companion collectibles with meaningful, balanced effects.
- [ ] Add reward feedback and collection summaries.
- [ ] Verify reward values and prevent farming/exploit loops.

## 8. Art, animation and effects
- [x] Add ten world palettes.
- [x] Add parallax background shapes.
- [x] Add themed environmental silhouettes.
- [x] Add platform surface treatments.
- [x] Add portal artwork.
- [x] Add pickup visuals for current collectible types.
- [ ] Create a cohesive original asset set for each world.
- [ ] Add layered foreground scenery and depth.
- [ ] Add animated environmental elements per world.
- [ ] Add particles for coins, stars, chests, shield and speed.
- [ ] Add weather effects where appropriate.
- [ ] Add transitions between worlds.
- [ ] Optimise canvas drawing and avoid unnecessary per-frame allocations.

## 9. Story and progression
- [x] Establish Kairo and the ten enchanted realms.
- [x] Add world arrival banners.
- [x] Add portal-based world progression.
- [x] Add score, coins and lives.
- [ ] Write a concise original story arc across the ten worlds.
- [ ] Add short dialogue/intro scenes without interrupting play.
- [ ] Add world objectives and completion conditions.
- [ ] Add boss/story milestones.
- [ ] Add end-of-world results and rewards.
- [ ] Add final ending sequence and credits.
- [x] Add sequential unlocked-world tracking; Level 1 completion unlocks the next slot without launching an unfinished world.

## 10. Menus and user experience
- [x] Add arcade-style opening title screen with Start Game, New Game, Load Game, Options, Instructions and Quit Game.
- [x] Add level-selection screen with Moonlight Forest unlocked and the remaining nine worlds locked until progression.
- [x] Add new-game overwrite confirmation and disable Load Game when no save exists.
- [x] Add saved adventure loading.
- [x] Add pause and resume.
- [x] Add save and exit.
- [x] Add game-over and completion screens.
- [x] Add sound toggle.
- [x] Rebuild menus as a consistent arcade-style UI with dedicated navigation screens and reusable menu rendering.
- [~] Add settings screen; sound toggle is implemented, while music, controls and accessibility settings remain future work.
- [x] Add confirmation before overwriting a saved adventure.
- [x] Add a world/level selection screen with sequential unlock rules.
- [ ] Add tutorial prompts for first-time players.
- [x] Add readable HUD indicators for shield and speed timers.
- [~] Add keyboard focus visibility, control labels, live world announcements and reduced-motion CSS; text-size and full contrast controls remain.
- [ ] Test all buttons and navigation paths end to end.
- [x] Fit the game to the device viewport without stretching: standard screens retain the original 16:9 composition, ultra-wide phones use a centred 1.9:1 gameplay stage, and narrower landscape screens are vertically centred.
- [x] Configure Android builds to launch in landscape orientation.

## 11. Audio and feedback
- [x] Add synthesised jump sound.
- [x] Add collection and power-up sounds.
- [x] Add enemy defeat sound.
- [x] Add damage/fall feedback sound.
- [x] Add persistent sound on/off preference.
- [ ] Compose original background music themes for the worlds.
- [ ] Add separate music and effects volume controls.
- [ ] Add world transition and boss music cues.
- [ ] Add audio ducking and prevent overlapping sound overload.
- [ ] Test audio behaviour on Android devices and after app resume.

## 12. Save data and progression safety
- [x] Save progress locally.
- [x] Save player position and checkpoint.
- [x] Save collected pickups and defeated enemies.
- [x] Save world, score, coins and lives.
- [x] Add a save schema version.
- [x] Bound restored world index, score, coins and lives.
- [x] Advance save schema to version 3 while accepting existing version 2 records.
- [x] Add backup/recovery for corrupt save data.
- [ ] Add explicit new-game overwrite confirmation.
- [ ] Test save/restore after app close, crash and Android process recreation.
- [ ] Verify all unlocked content and rewards restore correctly.

## 13. Android packaging and release
- [x] Add Capacitor Android wrapper configuration.
- [x] Add GitHub Actions Android debug APK workflow.
- [x] Pin Android SDK platform and build-tools versions.
- [x] Upload debug APK as a workflow artifact on successful builds.
- [ ] Verify APK installation, automatic landscape launch and responsive screen fit on a physical Android device, especially Samsung Galaxy S25 Ultra.
- [ ] Test touch input, sound, orientation, pause/resume and persistence on device.
- [ ] Add app icon, adaptive icon and splash screen.
- [ ] Add package identity, app versioning and release notes.
- [ ] Configure a secure release keystore outside the repository.
- [ ] Build and verify signed release APK.
- [ ] Build and verify signed Android App Bundle (AAB).
- [ ] Complete Play Console listing, privacy declarations and content rating.
- [ ] Run pre-release checks on supported Android versions and screen sizes.

## 14. Performance, quality and launch
- [ ] Profile frame rate on low-, mid- and high-range Android devices.
- [ ] Optimise memory, rendering and audio resource lifecycles.
- [ ] Test long play sessions for leaks and performance degradation.
- [~] Pause safely and clear held inputs when the app is backgrounded; incoming-call and process interruption testing remains.
- [ ] Test offline operation.
- [ ] Test all ten worlds, all collectibles, all enemies and all endings.
- [ ] Conduct usability testing with players unfamiliar with the game.
- [ ] Fix all critical and high-severity defects.
- [ ] Freeze release scope and create a release candidate.
- [ ] Produce a verified final APK and AAB.
- [ ] Publish release documentation and known limitations.

## Current verification snapshot
- Verified Android build: workflow run 48865951000, commit 421b49ed31775933d28a9850c355247713e49cf8. The run completed successfully and produced the `starbound-adventures-debug-apk` artifact (about 3.38 MB). This build includes the 50-task reliability batch; the newly handcrafted level is in the next build.
- The test suite now contains expanded regression coverage for viewport resizing across standard 16:9, ultra-wide 1.9:1-capped, and narrower landscape screens. Coverage includes saved-game restoration, corrupt-primary recovery from a backup, pause/resume, backgrounding, controller fallback, portal transitions, enemy patrol limits, movement bounds and the authored Moonlight Forest route. A compatibility fallback for rounded rectangles remains in place for older Android WebViews.
- Moving platforms oscillate vertically in selected realms, carry grounded players and release carry state on jumping. Variable jump height, gamepad controls, background pause handling, save schema v3 and backup recovery have also been implemented. Moonlight Forest now has a complete authored 27-platform route, three moving platforms, bespoke enemy encounters, a fixed midpoint checkpoint and a final star reward. Automated tests check the route's conservative jump spacing and portal connection. Physical play-testing is still required before calling it release-verified.
- A successful CI build proves that the automated checks and packaging steps completed. It does not replace physical-device gameplay testing.


## Latest mobile viewport correction
- [x] Replace the previous full-width logical viewport, which exposed too much horizontal world on ultra-wide phones, with a centred gameplay stage capped at 1.9:1. The stage keeps its 720-unit design height, uses a maximum logical width of 1368, and is uniformly scaled and centred in the actual viewport. The surrounding screen remains filled by the page background; gameplay is not stretched or cropped.
- [x] Use the visual viewport dimensions when available and add regression tests for 16:9, ultra-wide 2400×1080, and narrower 1280×800 landscape viewports.
- [ ] Confirm the visual result, touch target placement and safe-area behaviour on a physical Galaxy S25 Ultra before signing off Level 1.
