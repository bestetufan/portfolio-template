/* Decorative pixel cats.
 *
 * Two third-party sprite sheets are used, from two artists. They are not
 * included in this repository and must be downloaded separately; see the
 * README. The Little Black Cat pack by Aichan_owo (black/) covers the hero and
 * section cats (33x32 cells, 24 animations in list order). The Animated Pixel
 * Kittens pack by Last Tick (white/) powers the cat between the profile links
 * (32x32 cells; wash sit, scratch left, scratch right).
 *
 * The cats are purely decorative: they are aria-hidden, ignore pointer events,
 * and every link keeps working when a sheet or this script is missing.
 */
(() => {
  "use strict";

  const actions = document.querySelector(".hero__actions");
  const heroCat = actions ? actions.querySelector("[data-cat]") : null;
  const buttons = actions ? Array.from(actions.querySelectorAll(".button")) : [];
  const sectionCatElements = Array.from(
    document.querySelectorAll("[data-section-cat]")
  );
  const credits = document.querySelector("[data-cat-credits]");

  if (!actions || !heroCat || buttons.length < 2) {
    return;
  }

  const SHEET_URL =
    "assets/images/cats/black/Sprite Sheet Cat - Aichan_owo.png";
  const SOCIAL_SHEET_URL = "assets/images/cats/white/cat 1.9.png";

  // One cell in the Oreo sheet: 14 columns of 33px, 24 rows of 32px.
  const CELL_WIDTH = 33;
  const CELL_HEIGHT = 32;

  // The Free pack sheet uses 11 columns and 53 rows of 32px cells.
  const SOCIAL_CELL = 32;

  // The cats are drawn at twice the sprite size so the pixels stay crisp.
  const SCALE = 2;
  const DISPLAY_WIDTH = CELL_WIDTH * SCALE;
  const DISPLAY_HEIGHT = CELL_HEIGHT * SCALE;

  // Row numbers are 1-based and follow the package's animation list.
  const ANIMATIONS = {
    sitIdle: { row: 2, frames: 4, fps: 5, bottom: 29, centerX: 16.5 },
    standToSleep: { row: 4, frames: 5, fps: 8 },
    sleepIdle: { row: 5, frames: 5, fps: 5 },
    sleepToStand: { row: 6, frames: 5, fps: 8 },
    run: { row: 10, frames: 4, fps: 12 },
    // The attack frames end 3px above the cell bottom; the bottom value keeps
    // its paws on the same ground line as the sleeping frames.
    loopAttack: { row: 16, frames: 6, fps: 12, bottom: 25 },
    jumpIntoBox: { row: 17, frames: 8, fps: 10 },
    // The section cats peek out of a box; Play Box is their rest pose.
    playBox: { row: 19, frames: 5, fps: 5 },
    earUp: { row: 21, frames: 2, fps: 8 },
    scan: { row: 22, frames: 4, fps: 6 },
    jumpOutOfBox: { row: 24, frames: 7, fps: 10 },
  };

  // Rows in the Free pack sheet, following its animation list. The cat washes
  // itself while idle and scratches toward the profile link being used.
  // `bottom` and `centerX` are the visible art bounds of the animation in the
  // 32x32 cell, so the player can centre each pose and keep one baseline.
  const SOCIAL_ANIMATIONS = {
    washSit: { row: 37, frames: 9, fps: 6, bottom: 24, centerX: 18 },
    scratchLeft: { row: 40, frames: 11, fps: 10, bottom: 24, centerX: 17 },
    scratchRight: { row: 41, frames: 11, fps: 10, bottom: 24, centerX: 17.5 },
    sleep1l: { row: 13, frames: 2, fps: 3, bottom: 23, centerX: 16 },
    sleep3r: { row: 18, frames: 2, fps: 3, bottom: 22, centerX: 15.5 },
    sleep4r: { row: 20, frames: 2, fps: 3, bottom: 23, centerX: 15.5 },
  };

  // The section cat scans from its box, jumps out, runs to the end of the
  // heading line, sleeps there, wakes up, runs back, and jumps into the box
  // again. The long stages last six seconds; the jump transitions use their
  // natural sprite length so the movements stay in order.
  const RUN_MS = 6000;
  const SCAN_MS = 6000;
  const SLEEP_MS = 6000;
  // The static box uses this frame of the jump-out animation, which contains
  // the box itself without the cat.
  const EMPTY_BOX = { name: "jumpOutOfBox", frame: 0 };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* Animation player --------------------------------------------------- */

  // The shared baseline: sprite cats stand 4px above the bottom of their cell.
  const BASELINE_INSET = 4 * SCALE;

  function createPlayer(element, animations, cellWidth, cellHeight) {
    let rafId = 0;
    let done = null;

    function renderFrame(name, index) {
      const animation = animations[name];
      const column = index % animation.frames;
      // Centre the visible art in the element. The Free pack cats have a
      // smaller drawing inside a 32x32 cell, so this keeps them centred in
      // the same 66x64 box the Oreo cats use.
      const boxWidth = element.clientWidth || cellWidth * SCALE;
      const shiftX =
        animation.centerX === undefined
          ? 0
          : boxWidth / 2 - animation.centerX * SCALE;
      const shiftY =
        animation.bottom === undefined
          ? 0
          : cellHeight * SCALE - BASELINE_INSET - animation.bottom * SCALE;
      element.style.backgroundPosition =
        `${-column * cellWidth * SCALE + shiftX}px ${-(animation.row - 1) * cellHeight * SCALE + shiftY}px`;
    }

    function stopAnimation() {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      rafId = 0;
      const resolve = done;
      done = null;
      if (resolve) {
        resolve();
      }
    }

    function startAnimation(name, loop) {
      stopAnimation();

      const animation = animations[name];
      const started = performance.now();

      return new Promise((resolve) => {
        done = resolve;

        function step(now) {
          const frame = Math.floor((now - started) / (1000 / animation.fps));

          if (!loop && frame >= animation.frames) {
            renderFrame(name, animation.frames - 1);
            rafId = 0;
            const finish = done;
            done = null;
            if (finish) {
              finish();
            }
            return;
          }

          renderFrame(name, frame % animation.frames);
          rafId = requestAnimationFrame(step);
        }

        rafId = requestAnimationFrame(step);
      });
    }

    // Play an animation for a fixed amount of time. Looping animations keep
    // cycling for the whole stage; one-shot animations hold their final frame
    // until the stage ends.
    function playFor(name, duration, loop) {
      stopAnimation();

      const animation = animations[name];
      const started = performance.now();
      let finished = false;

      return new Promise((resolve) => {
        done = resolve;

        function step(now) {
          const elapsed = now - started;

          if (elapsed >= duration) {
            rafId = 0;
            const finish = done;
            done = null;
            if (finish) {
              finish();
            }
            return;
          }

          const frame = Math.floor((elapsed / 1000) * animation.fps);

          if (loop) {
            renderFrame(name, frame % animation.frames);
          } else if (!finished) {
            if (frame < animation.frames) {
              renderFrame(name, frame);
            } else {
              renderFrame(name, animation.frames - 1);
              finished = true;
            }
          }

          rafId = requestAnimationFrame(step);
        }

        rafId = requestAnimationFrame(step);
      });
    }

    return { element, renderFrame, stopAnimation, startAnimation, playFor };
  }

  const hero = createPlayer(heroCat, ANIMATIONS, CELL_WIDTH, CELL_HEIGHT);

  let ready = false;
  let state = "sleep";
  let sequence = 0;
  let sleepTimer = 0;
  let rest = { x: 0, y: 0 };

  /* Hero position ------------------------------------------------------ */

  function measure() {
    const box = actions.getBoundingClientRect();
    const first = buttons[0].getBoundingClientRect();
    const last = buttons[buttons.length - 1].getBoundingClientRect();
    const stacked = Math.abs(first.top - last.top) > 1;

    rest = stacked
      ? {
          x: (box.width - DISPLAY_WIDTH) / 2,
          y:
            first.bottom -
            box.top +
            (last.top - first.bottom - DISPLAY_HEIGHT) / 2,
        }
      : {
          x: (first.right + last.left) / 2 - box.left - DISPLAY_WIDTH / 2,
          // Centre the cat vertically in the action row, like the buttons.
          y: (box.height - DISPLAY_HEIGHT) / 2,
        };
  }

  function placeRest() {
    heroCat.style.left = `${rest.x}px`;
    heroCat.style.top = `${rest.y}px`;
  }

  function faceToward(button) {
    const box = actions.getBoundingClientRect();
    const first = buttons[0].getBoundingClientRect();
    const last = buttons[buttons.length - 1].getBoundingClientRect();

    if (Math.abs(first.top - last.top) > 1) {
      heroCat.dataset.facing =
        buttons.indexOf(button) === 0 ? "left" : "right";
      return;
    }

    const rect = button.getBoundingClientRect();
    const catCenter = box.left + rest.x + DISPLAY_WIDTH / 2;
    const buttonCenter = rect.left + rect.width / 2;

    heroCat.dataset.facing = buttonCenter < catCenter ? "left" : "right";
  }

  /* Hero sequences ----------------------------------------------------- */

  function cancelScheduledSleep() {
    if (sleepTimer) {
      window.clearTimeout(sleepTimer);
      sleepTimer = 0;
    }
  }

  function sleepSoon(delay) {
    cancelScheduledSleep();
    sleepTimer = window.setTimeout(() => {
      sleepTimer = 0;
      goToSleep();
    }, delay);
  }

  async function startAttackLoop(button) {
    if (!ready || reduceMotion.matches) {
      return;
    }

    cancelScheduledSleep();

    const token = ++sequence;
    faceToward(button);

    if (state === "attack") {
      return;
    }

    if (state === "sleep") {
      state = "stand";
      await hero.startAnimation("sleepToStand", false);
      if (token !== sequence) {
        return;
      }
    }

    state = "attack";
    hero.startAnimation("loopAttack", true);
  }

  async function goToSleep() {
    if (!ready || reduceMotion.matches) {
      return;
    }

    cancelScheduledSleep();

    const token = ++sequence;
    if (state === "sleep") {
      return;
    }

    state = "stand";
    await hero.startAnimation("standToSleep", false);
    if (token !== sequence) {
      return;
    }

    state = "sleep";
    heroCat.dataset.facing = "right";
    hero.startAnimation("sleepIdle", true);
  }

  /* Social cat --------------------------------------------------------- */

  // The cat between the GitHub and LinkedIn links washes itself while both
  // links are idle. Using a link plays the scratch that faces it: scratch left
  // for the left (GitHub) link, scratch right for the right (LinkedIn) link.
  const socialCatElement = document.querySelector("[data-social-cat]");
  const socialLinks = Array.from(
    document.querySelectorAll(".hero__social .social-link")
  );

  // The hero cat only attacks for the Projects and Resume buttons. Moving to a
  // profile link puts it back to sleep, so following GitHub or LinkedIn never
  // leaves it attacking while the new tab opens.
  socialLinks.forEach((link) => {
    link.addEventListener("pointerenter", goToSleep);
    link.addEventListener("focus", goToSleep);
    link.addEventListener("click", goToSleep);
  });

  const socialCat =
    socialCatElement && socialLinks.length === 2
      ? createPlayer(
          socialCatElement,
          SOCIAL_ANIMATIONS,
          SOCIAL_CELL,
          SOCIAL_CELL
        )
      : null;

  // Sleeper cats: the footer's sitting cat uses the Oreo sheet, the rest use
  // the Free pack sheet.
  const sleeperElements = Array.from(
    document.querySelectorAll("[data-sleeper]")
  );

  function buildSleepers(elements, animations, cellWidth, cellHeight) {
    return elements
      .map((element) => {
        const name = element.dataset.sleeper;
        if (!animations[name]) {
          return null;
        }

        return {
          element,
          name,
          player: createPlayer(element, animations, cellWidth, cellHeight),
        };
      })
      .filter(Boolean);
  }

  const freeSleepers = buildSleepers(
    sleeperElements.filter(
      (element) => element.dataset.sleeperSheet !== "oreo"
    ),
    SOCIAL_ANIMATIONS,
    SOCIAL_CELL,
    SOCIAL_CELL
  );

  const oreoSleepers = buildSleepers(
    sleeperElements.filter(
      (element) => element.dataset.sleeperSheet === "oreo"
    ),
    ANIMATIONS,
    CELL_WIDTH,
    CELL_HEIGHT
  );

  let socialReady = false;
  let socialTimer = 0;
  let socialState = "washSit";
  const socialActive = new Set();

  function socialNameFor(index) {
    return index === 0 ? "scratchLeft" : "scratchRight";
  }

  function playSocial(name) {
    if (!socialReady || socialState === name) {
      return;
    }

    socialState = name;
    window.clearTimeout(socialTimer);
    socialTimer = 0;

    if (reduceMotion.matches) {
      socialCat.renderFrame(name, 0);
      return;
    }

    socialCat.startAnimation(name, true);
  }

  function restSocial() {
    if (!socialReady) {
      return;
    }

    window.clearTimeout(socialTimer);
    socialTimer = window.setTimeout(() => {
      socialTimer = 0;
      if (socialActive.size === 0) {
        playSocial("washSit");
      }
    }, 80);
  }

  function setSocialActive(link, active) {
    if (!socialCat) {
      return;
    }

    if (active) {
      socialActive.add(link);
      playSocial(socialNameFor(socialLinks.indexOf(link)));
    } else {
      socialActive.delete(link);
      restSocial();
    }
  }

  if (socialCat) {
    socialLinks.forEach((link, index) => {
      const name = socialNameFor(index);

      link.addEventListener("pointerenter", () => setSocialActive(link, true));
      link.addEventListener("focus", () => setSocialActive(link, true));
      link.addEventListener("pointerleave", () => setSocialActive(link, false));
      link.addEventListener("blur", () => setSocialActive(link, false));
      link.addEventListener("click", () => {
        if (!socialReady || reduceMotion.matches) {
          return;
        }

        // Restart the scratch on every click, then fall back to the idle wash
        // so touch taps never leave the cat scratching forever.
        socialState = "";
        playSocial(name);
        window.clearTimeout(socialTimer);
        socialTimer = window.setTimeout(() => {
          socialTimer = 0;
          socialActive.delete(link);
          if (socialActive.size === 0) {
            playSocial("washSit");
          }
        }, 1500);
      });
    });
  }

  /* Section cats ------------------------------------------------------- */

  const sectionCats = sectionCatElements
    .map((runner) => {
      const section = runner.closest("section");
      if (!section || !section.id) {
        return null;
      }

      const heading = section.querySelector(".panel__heading");
      const box = section.querySelector("[data-section-box]");
      if (!heading || !box) {
        return null;
      }

      return {
        runner,
        runnerPlayer: createPlayer(runner, ANIMATIONS, CELL_WIDTH, CELL_HEIGHT),
        box,
        boxPlayer: createPlayer(box, ANIMATIONS, CELL_WIDTH, CELL_HEIGHT),
        heading,
        section,
        sequence: 0,
        inView: false,
        startLeft: 0,
        endLeft: 0,
        top: 0,
      };
    })
    .filter(Boolean);

  function revealSectionBox(sectionCat) {
    sectionCat.box.hidden = false;
    sectionCat.boxPlayer.renderFrame("playBox", 0);
    sectionCat.runner.hidden = true;
  }

  function measureSectionCat(sectionCat) {
    const headingRect = sectionCat.heading.getBoundingClientRect();
    const boxRect = sectionCat.box.getBoundingClientRect();

    sectionCat.top = boxRect.top - headingRect.top;
    sectionCat.startLeft = boxRect.left - headingRect.left;
    sectionCat.endLeft = Math.max(
      sectionCat.startLeft,
      headingRect.width - DISPLAY_WIDTH
    );

    sectionCat.runner.style.top = `${sectionCat.top}px`;
    if (sectionCat.runner.hidden) {
      sectionCat.runner.style.left = `${sectionCat.startLeft}px`;
    }
  }

  function setRunnerLeft(sectionCat, left) {
    sectionCat.runner.style.transition = "none";
    sectionCat.runner.style.left = `${left}px`;
    // Flush the start position so the next change can animate.
    void sectionCat.runner.offsetWidth;
  }

  function showRunner(sectionCat) {
    sectionCat.runner.hidden = false;
    sectionCat.runner.dataset.facing = "right";
    sectionCat.runner.style.top = `${sectionCat.top}px`;
    setRunnerLeft(sectionCat, sectionCat.startLeft);
  }

  function hideRunner(sectionCat) {
    sectionCat.runnerPlayer.stopAnimation();
    sectionCat.runner.hidden = true;
    sectionCat.runner.style.transition = "none";
    sectionCat.runner.style.left = `${sectionCat.startLeft}px`;
  }

  function moveRunner(sectionCat, left, duration) {
    sectionCat.runner.style.transition = `left ${duration}ms linear`;
    sectionCat.runner.style.left = `${left}px`;
  }

  async function runSectionCat(sectionCat, token) {
    await sectionCat.boxPlayer.startAnimation("earUp", false);
    if (token !== sectionCat.sequence) {
      return;
    }

    while (token === sectionCat.sequence) {
      await sectionCat.boxPlayer.playFor("scan", SCAN_MS, true);
      if (token !== sectionCat.sequence) {
        return;
      }

      // The box stays in place; the runner leaves it and moves right.
      sectionCat.boxPlayer.stopAnimation();
      sectionCat.boxPlayer.renderFrame(EMPTY_BOX.name, EMPTY_BOX.frame);
      showRunner(sectionCat);
      await sectionCat.runnerPlayer.startAnimation("jumpOutOfBox", false);
      if (token !== sectionCat.sequence) {
        return;
      }

      moveRunner(sectionCat, sectionCat.endLeft, RUN_MS);
      await sectionCat.runnerPlayer.playFor("run", RUN_MS, true);
      if (token !== sectionCat.sequence) {
        return;
      }
      setRunnerLeft(sectionCat, sectionCat.endLeft);

      await sectionCat.runnerPlayer.startAnimation("standToSleep", false);
      if (token !== sectionCat.sequence) {
        return;
      }
      await sectionCat.runnerPlayer.playFor("sleepIdle", SLEEP_MS, true);
      if (token !== sectionCat.sequence) {
        return;
      }

      await sectionCat.runnerPlayer.startAnimation("sleepToStand", false);
      if (token !== sectionCat.sequence) {
        return;
      }
      sectionCat.runner.dataset.facing = "left";
      moveRunner(sectionCat, sectionCat.startLeft, RUN_MS);
      await sectionCat.runnerPlayer.playFor("run", RUN_MS, true);
      if (token !== sectionCat.sequence) {
        return;
      }
      setRunnerLeft(sectionCat, sectionCat.startLeft);

      sectionCat.runner.dataset.facing = "right";
      await sectionCat.runnerPlayer.startAnimation("jumpIntoBox", false);
      if (token !== sectionCat.sequence) {
        return;
      }

      hideRunner(sectionCat);
      sectionCat.boxPlayer.renderFrame("playBox", 0);
    }
  }

  function playSectionCat(sectionCat) {
    if (!ready) {
      return;
    }

    const token = ++sectionCat.sequence;
    revealSectionBox(sectionCat);
    sectionCat.boxPlayer.stopAnimation();
    sectionCat.runnerPlayer.stopAnimation();
    sectionCat.runner.hidden = true;
    measureSectionCat(sectionCat);

    if (reduceMotion.matches) {
      sectionCat.boxPlayer.renderFrame("playBox", 0);
      return;
    }

    runSectionCat(sectionCat, token);
  }

  function stopSectionCat(sectionCat) {
    sectionCat.sequence++;
    sectionCat.boxPlayer.stopAnimation();
    sectionCat.runnerPlayer.stopAnimation();
    sectionCat.runner.hidden = true;
    sectionCat.runner.style.transition = "none";
    sectionCat.boxPlayer.renderFrame("playBox", 0);
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const sectionCat = sectionCats.find(
          (candidate) => candidate.box === entry.target
        );
        if (!sectionCat) {
          return;
        }

        if (entry.isIntersecting) {
          if (!sectionCat.inView) {
            sectionCat.inView = true;
            playSectionCat(sectionCat);
          }
        } else if (sectionCat.inView) {
          sectionCat.inView = false;
          stopSectionCat(sectionCat);
        }
      });
    },
    { threshold: 0.6, rootMargin: "0px 0px -15% 0px" }
  );

  /* Click / tap: navigate immediately, without restarting the attack. --- */

  function onClick(event) {
    if (!ready || reduceMotion.matches) {
      return;
    }

    // Let the browser handle modified clicks (new tab, new window, download).
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    // The link navigates immediately. Keep the current attack running while
    // the page scrolls, so clicking never restarts the animation.
    if (state === "attack") {
      faceToward(this);
    } else {
      startAttackLoop(this);
    }

    // Pointer and touch clicks stay awake briefly while the page scrolls;
    // keyboard activation keeps attacking while the link has focus.
    if (event.detail > 0) {
      sleepSoon(1000);
    }

    // If the target section is already on screen, replay its cat now.
    // Otherwise the intersection observer starts it as the section arrives.
    const href = this.getAttribute("href") || "";
    if (href.charAt(0) === "#") {
      const sectionCat = sectionCats.find(
        (candidate) => `#${candidate.section.id}` === href
      );
      if (sectionCat && sectionCat.inView) {
        playSectionCat(sectionCat);
      }
    }
  }

  /* Events ------------------------------------------------------------- */

  // Single-page navigation: the hero buttons scroll to their section without
  // writing #projects or #resume into the address bar. A hash left over from
  // an older link is removed on load, so a refresh always starts at the hero.
  history.scrollRestoration = "manual";

  function onNavigate(event) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const href = this.getAttribute("href") || "";
    if (href.charAt(0) !== "#") {
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (!target) {
      return;
    }

    event.preventDefault();
    target.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start",
    });
  }

  buttons.forEach((button) => {
    button.addEventListener("click", onNavigate);
    button.addEventListener("click", onClick);
  });

  window.addEventListener("load", () => {
    if (location.hash) {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch {
        // Some browsers reject replaceState on file: URLs; the scroll below
        // still starts at the hero.
      }
    }

    window.scrollTo(0, 0);
  });

  if (canHover.matches) {
    buttons.forEach((button) => {
      button.addEventListener("pointerenter", () => startAttackLoop(button));
      button.addEventListener("focus", () => startAttackLoop(button));
    });

    actions.addEventListener("pointerleave", () => {
      if (!sleepTimer) {
        goToSleep();
      }
    });
    actions.addEventListener("focusout", (event) => {
      if (!actions.contains(event.relatedTarget) && !sleepTimer) {
        goToSleep();
      }
    });
  }

  window.addEventListener("resize", () => {
    if (!ready) {
      return;
    }

    measure();
    placeRest();
    sectionCats.forEach(measureSectionCat);
  });

  // The hero row can rewrap after the image loads or the viewport changes, so
  // re-place the cat whenever the actions area changes size.
  window.addEventListener("load", () => {
    if (!ready) {
      return;
    }

    measure();
    placeRest();
  });

  if ("ResizeObserver" in window) {
    const actionsObserver = new ResizeObserver(() => {
      if (!ready) {
        return;
      }

      measure();
      placeRest();
    });
    actionsObserver.observe(actions);
  }

  reduceMotion.addEventListener("change", () => {
    if (!ready) {
      return;
    }

    sequence++;
    hero.stopAnimation();
    measure();
    placeRest();

    if (reduceMotion.matches) {
      hero.renderFrame("sleepIdle", 0);
      state = "sleep";
    } else {
      state = "sleep";
      hero.startAnimation("sleepIdle", true);
    }

    sectionCats.forEach((sectionCat) => {
      sectionCat.sequence++;
      sectionCat.boxPlayer.stopAnimation();
      sectionCat.runnerPlayer.stopAnimation();
      sectionCat.runner.hidden = true;
      sectionCat.runner.style.transition = "none";
      sectionCat.boxPlayer.renderFrame("playBox", 0);

      if (!reduceMotion.matches && sectionCat.inView) {
        playSectionCat(sectionCat);
      }
    });

    oreoSleepers.forEach((sleeper) => {
      sleeper.player.stopAnimation();
      sleeper.player.renderFrame(sleeper.name, 0);

      if (!reduceMotion.matches) {
        sleeper.player.startAnimation(sleeper.name, true);
      }
    });

    if (socialReady) {
      window.clearTimeout(socialTimer);
      socialTimer = 0;
      socialState = "";

      if (socialCat) {
        socialCat.stopAnimation();

        if (reduceMotion.matches) {
          socialCat.renderFrame("washSit", 0);
        } else if (socialActive.size > 0) {
          const link = Array.from(socialActive).pop();
          playSocial(socialNameFor(socialLinks.indexOf(link)));
        } else {
          playSocial("washSit");
        }
      }

      freeSleepers.forEach((sleeper) => {
        sleeper.player.stopAnimation();
        sleeper.player.renderFrame(sleeper.name, 0);

        if (!reduceMotion.matches) {
          sleeper.player.startAnimation(sleeper.name, true);
        }
      });
    }
  });

  /* Boot --------------------------------------------------------------- */

  // The credit line names the sprite artists, so it only appears when at least
  // one of the optional sheets has loaded.
  function revealCredits() {
    if (credits) {
      credits.hidden = false;
    }
  }

  function initFreeCats() {
    socialReady = true;
    revealCredits();
    const backgroundSize =
      `${socialImage.naturalWidth * SCALE}px ${socialImage.naturalHeight * SCALE}px`;
    const freeElements = [
      ...(socialCat ? [socialCatElement] : []),
      ...freeSleepers.map((sleeper) => sleeper.element),
    ];

    freeElements.forEach((element) => {
      element.style.backgroundImage =
        `url("${encodeURI(SOCIAL_SHEET_URL)}")`;
      element.style.backgroundSize = backgroundSize;
      element.hidden = false;
    });

    if (socialCat) {
      socialCat.renderFrame("washSit", 0);

      if (!reduceMotion.matches) {
        socialCat.startAnimation("washSit", true);
      }
    }

    freeSleepers.forEach((sleeper) => {
      sleeper.player.renderFrame(sleeper.name, 0);

      if (!reduceMotion.matches) {
        sleeper.player.startAnimation(sleeper.name, true);
      }
    });
  }

  function init() {
    ready = true;
    revealCredits();
    const backgroundSize =
      `${image.naturalWidth * SCALE}px ${image.naturalHeight * SCALE}px`;

    [
      hero,
      ...sectionCats.flatMap((sectionCat) => [
        sectionCat.runnerPlayer,
        sectionCat.boxPlayer,
      ]),
      ...oreoSleepers.map((sleeper) => sleeper.player),
    ].forEach((player) => {
      player.element.style.backgroundImage =
        `url("${encodeURI(SHEET_URL)}")`;
      player.element.style.backgroundSize = backgroundSize;
    });

    // Only reserve the extra space between Projects and Resume once the sprite
    // is available; without the cat assets the buttons stay close together.
    actions.classList.add("has-cat");
    heroCat.hidden = false;
    heroCat.dataset.facing = "right";
    measure();
    placeRest();
    hero.renderFrame("sleepIdle", 0);
    state = "sleep";

    // The footer's Oreo cat starts sitting still and idles in place.
    oreoSleepers.forEach((sleeper) => {
      sleeper.element.hidden = false;
      sleeper.player.renderFrame(sleeper.name, 0);

      if (!reduceMotion.matches) {
        sleeper.player.startAnimation(sleeper.name, true);
      }
    });

    sectionCats.forEach((sectionCat) => {
      revealSectionBox(sectionCat);
      measureSectionCat(sectionCat);
      sectionObserver.observe(sectionCat.box);
    });

    if (!reduceMotion.matches) {
      hero.startAnimation("sleepIdle", true);
    }
  }

  const image = new Image();
  image.addEventListener("load", init, { once: true });
  image.src = encodeURI(SHEET_URL);

  const socialImage = new Image();
  if (socialCat || freeSleepers.length > 0) {
    socialImage.addEventListener("load", initFreeCats, { once: true });
    socialImage.src = encodeURI(SOCIAL_SHEET_URL);
  }
})();
