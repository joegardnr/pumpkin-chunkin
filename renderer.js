// Canvas 2D renderer for Pumpkin Chunkin (Hill Scene + Hot Chocolate Bonus Scene)
const Renderer = (() => {
  const { W, H, LAUNCH_Y, CREEK_Y, WOODS_TOP_Y, WOODS_BOTTOM_Y, getPerspectiveScale } = Chunkin;

  function drawHillScene(ctx, state, time) {
    const { field, pumpkins, activePumpkin, isSliding, schooner, commodore, gator, cardinals, particles, ripples, popups, fallingLeaves, pumpkinsRemaining, shakeX, shakeY } = state;
    const { round, ramp, trashcan, trees, flash, wildlife, rocks, groundLeaves } = field;

    ctx.save();
    ctx.translate(shakeX || 0, shakeY || 0);

    // 1. Backyard sloped grass hill gradient
    const hillGrad = ctx.createLinearGradient(0, WOODS_BOTTOM_Y - 30, 0, H);
    hillGrad.addColorStop(0, round.grassTop);
    hillGrad.addColorStop(0.55, round.grassBottom);
    hillGrad.addColorStop(1, "#3b5920");
    ctx.fillStyle = hillGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Converging mowed perspective stripes (softly feathered into woodline)
    const stripeGrad = ctx.createLinearGradient(0, WOODS_BOTTOM_Y - 20, 0, WOODS_BOTTOM_Y + 75);
    stripeGrad.addColorStop(0, "rgba(255, 232, 170, 0)");
    stripeGrad.addColorStop(1, round.stripeTint);
    ctx.fillStyle = stripeGrad;
    const stripeCount = 9;
    for (let i = 0; i < stripeCount; i += 2) {
      const t0 = i / stripeCount;
      const t1 = (i + 1) / stripeCount;
      const topX0 = 35 + t0 * (W - 70);
      const topX1 = 35 + t1 * (W - 70);
      const botX0 = -45 + t0 * (W + 90);
      const botX1 = -45 + t1 * (W + 90);
      ctx.beginPath();
      ctx.moveTo(topX0, WOODS_BOTTOM_Y - 20);
      ctx.lineTo(topX1, WOODS_BOTTOM_Y - 20);
      ctx.lineTo(botX1, H);
      ctx.lineTo(botX0, H);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Wooded floor transition zone
    const woodsGrad = ctx.createLinearGradient(0, WOODS_TOP_Y - 12, 0, WOODS_BOTTOM_Y + 26);
    woodsGrad.addColorStop(0, "#2f2719");
    woodsGrad.addColorStop(0.55, round.woodsBg);
    woodsGrad.addColorStop(1, "rgba(75, 92, 38, 0)");
    ctx.fillStyle = woodsGrad;
    ctx.fillRect(0, WOODS_TOP_Y - 12, W, WOODS_BOTTOM_Y - WOODS_TOP_Y + 38);

    // Soft tree shadow patches on woodline
    for (const tr of trees) {
      ctx.fillStyle = tr.shadeColor;
      ctx.beginPath();
      ctx.ellipse(tr.x + 12, tr.y + 8, tr.canopyRadius * 0.9, tr.canopyRadius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Creek / Stream at the back of the woods
    drawCreek(ctx, round, rocks, ripples, time);

    // 4b. Vanderbilt Commodore boat sailing in the creek
    if (commodore) {
      drawCommodoreBoat(ctx, commodore, time);
    }

    // 4c. Florida Gator emerging from the creek
    if (gator) {
      drawGator(ctx, gator, time);
    }

    // 5. Fallen leaves on the ground
    for (const leaf of groundLeaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot);
      ctx.fillStyle = leaf.color;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Rustic split-rail fence edges framing the hill
    drawSideFences(ctx);

    // 7. Launch crest line & cozy staging mat
    drawLaunchArea(ctx, pumpkinsRemaining);

    // 8. Ramp near the bottom of the hill
    drawRamp(ctx, ramp);

    // 9. Slide-to-aim side ticks around ready pumpkin (no directional arrow)
    if (activePumpkin && activePumpkin.state === "ready") {
      drawSlideTicks(ctx, activePumpkin, isSliding, time);
    }

    // 10. Depth-sorted midground entities (trees' trunks, trashcan, wildlife, Flash, pumpkins)
    const drawList = [];

    drawList.push({
      y: trashcan.y,
      draw: () => drawTrashcan(ctx, trashcan)
    });

    for (const tr of trees) {
      drawList.push({
        y: tr.y,
        draw: () => drawTreeTrunk(ctx, tr)
      });
    }

    for (const animal of wildlife) {
      drawList.push({
        y: animal.y,
        draw: () => drawWildlife(ctx, animal, time)
      });
    }

    if (schooner && schooner.telegraphTimer <= 0) {
      drawList.push({
        y: schooner.y,
        draw: () => drawSoonerSchooner(ctx, schooner, time)
      });
    }

    drawList.push({
      y: flash.y,
      draw: () => drawFlash(ctx, flash, time)
    });

    for (const p of pumpkins) {
      if (p.state === "exploded" || p.state === "inTrashcan" || p.state === "rotted") continue;
      drawList.push({
        y: p.y,
        draw: () => drawPumpkin(ctx, p)
      });
    }

    if (activePumpkin && activePumpkin.state === "ready") {
      drawList.push({
        y: activePumpkin.y,
        draw: () => drawPumpkin(ctx, activePumpkin, true, time)
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 11. Semi-translucent autumn canopies so rolling pumpkins stay readable underneath
    for (const tr of trees) {
      drawTreeCanopy(ctx, tr, time);
    }

    // 11b. Louisville Cardinal flock bursting out of a hit tree
    if (cardinals && cardinals.length > 0) {
      for (const bird of cardinals) {
        drawCardinal(ctx, bird);
      }
    }

    // 12. Particles (chunks, seeds, splats, water splashes, metallic stars)
    drawParticles(ctx, particles);

    // 13. Drifting ambient autumn leaves
    drawFallingLeaves(ctx, fallingLeaves, time);

    // 14. Round warm lighting tint
    ctx.fillStyle = round.ambientOverlay;
    ctx.fillRect(0, 0, W, H);

    // 15. Wildlife & Schooner edge telegraph warning arrows
    for (const animal of wildlife) {
      if (animal.telegraphTimer > 0 && !animal.hitByPumpkin) {
        drawWildlifeTelegraph(ctx, animal, time);
      }
    }
    if (schooner && schooner.telegraphTimer > 0) {
      drawSchoonerTelegraph(ctx, schooner, time);
    }

    // 16. Flash speech bubble on top so it's always crisp and clear of his cap
    if (flash.speech && flash.speechTimer > 0) {
      const fs = getPerspectiveScale(flash.y) * 1.15;
      drawSpeechBubble(ctx, flash.x, flash.y - 68 * fs - flash.hopZ * fs, flash.speech);
    }

    // 17. Floating score popups
    drawPopups(ctx, popups);

    ctx.restore();
  }

  function drawCreek(ctx, round, rocks, ripples, time) {
    // Muddy/pebbly bank
    ctx.fillStyle = "#5c4b36";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, CREEK_Y + 18);
    ctx.quadraticCurveTo(W * 0.72, CREEK_Y + 6, W * 0.5, CREEK_Y + 16);
    ctx.quadraticCurveTo(W * 0.25, CREEK_Y + 24, 0, CREEK_Y + 12);
    ctx.closePath();
    ctx.fill();

    // Water gradient
    const waterGrad = ctx.createLinearGradient(0, 0, 0, CREEK_Y + 8);
    waterGrad.addColorStop(0, round.creekBottom);
    waterGrad.addColorStop(0.6, round.creekTop);
    waterGrad.addColorStop(1, "#5ca7c2");
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, CREEK_Y + 6);
    ctx.quadraticCurveTo(W * 0.72, CREEK_Y - 5, W * 0.5, CREEK_Y + 6);
    ctx.quadraticCurveTo(W * 0.25, CREEK_Y + 13, 0, CREEK_Y + 3);
    ctx.closePath();
    ctx.fill();

    // Animated flowing current lines
    ctx.save();
    ctx.strokeStyle = "rgba(225, 248, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let row = 0; row < 4; row++) {
      const y = 18 + row * 19;
      for (let i = 0; i < 4; i++) {
        const offset = ((time * (28 + row * 6) + i * 130 + row * 40) % (W + 100)) - 50;
        ctx.beginPath();
        ctx.moveTo(offset, y + Math.sin(time * 2 + i) * 1.8);
        ctx.lineTo(offset + 34 + (i % 2) * 14, y + Math.cos(time * 2 + row) * 1.8);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Mossy creek rocks
    for (const rock of rocks) {
      ctx.fillStyle = "rgba(18, 35, 42, 0.35)";
      ctx.beginPath();
      ctx.ellipse(rock.x + 2, rock.y + 3, rock.rx, rock.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rock.tone;
      ctx.beginPath();
      ctx.ellipse(rock.x, rock.y, rock.rx, rock.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.ellipse(rock.x - rock.rx * 0.25, rock.y - rock.ry * 0.25, rock.rx * 0.45, rock.ry * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expanding creek ripples
    for (const r of ripples) {
      ctx.save();
      ctx.strokeStyle = `rgba(220, 248, 255, ${Math.max(0, r.alpha)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius * 1.35, r.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle "CREEK" label on upper water edge
    ctx.save();
    ctx.font = "bold 10px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = "rgba(235, 250, 255, 0.48)";
    ctx.textAlign = "center";
    ctx.fillText("〜  THE CREEK  +300  〜", W / 2, 54);
    ctx.restore();
  }

  function drawSideFences(ctx) {
    ctx.save();
    const postCount = 6;
    for (let side = 0; side < 2; side++) {
      const isLeft = side === 0;
      const posts = [];
      for (let i = 0; i < postCount; i++) {
        const t = i / (postCount - 1);
        const y = 265 + t * (H - 300);
        const x = isLeft ? 20 - t * 14 : W - 20 + t * 14;
        posts.push({ x, y, s: getPerspectiveScale(y) });
      }

      // Rails
      ctx.strokeStyle = "#6c4829";
      for (let i = 0; i < posts.length - 1; i++) {
        const a = posts[i];
        const b = posts[i + 1];
        ctx.lineWidth = 4 * ((a.s + b.s) * 0.5);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 12 * a.s);
        ctx.lineTo(b.x, b.y - 12 * b.s);
        ctx.moveTo(a.x, a.y - 24 * a.s);
        ctx.lineTo(b.x, b.y - 24 * b.s);
        ctx.stroke();
      }

      // Posts
      for (const p of posts) {
        const pw = 8 * p.s;
        const ph = 32 * p.s;
        ctx.fillStyle = "#53351d";
        ctx.fillRect(p.x - pw / 2, p.y - ph, pw, ph);
        ctx.fillStyle = "#7c5533";
        ctx.fillRect(p.x - pw / 2, p.y - ph, pw * 0.45, ph);
      }
    }
    ctx.restore();
  }

  function drawLaunchArea(ctx, pumpkinsRemaining) {
    ctx.save();
    // Subtle worn ridge line along the hill crest
    ctx.strokeStyle = "rgba(255, 240, 200, 0.34)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(42, LAUNCH_Y);
    ctx.lineTo(W - 42, LAUNCH_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small decorative pile of remaining pumpkins in bottom-left corner
    const showPile = Math.min(Math.max(0, pumpkinsRemaining - 1), 6);
    const pileCoords = [
      { x: 44, y: 742, r: 13, c: "#ec7220" },
      { x: 67, y: 748, r: 12, c: "#f2efe2" },
      { x: 30, y: 754, r: 11, c: "#d9561a" },
      { x: 54, y: 760, r: 13, c: "#f4a135" },
      { x: 80, y: 762, r: 11, c: "#ec7220" },
      { x: 38, y: 771, r: 12, c: "#eeb178" }
    ];
    for (let i = 0; i < showPile; i++) {
      const m = pileCoords[i];
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(m.x + 2, m.y + 4, m.r * 1.1, m.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = m.c;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.r * 1.05, m.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(70, 30, 8, 0.25)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#5c4223";
      ctx.fillRect(m.x - 1.5, m.y - m.r - 1, 3, 5);
    }
    ctx.restore();
  }

  function drawRamp(ctx, ramp) {
    const s = getPerspectiveScale(ramp.y);
    const w = ramp.width * s;
    const h = ramp.height * s;
    const bump = ramp.boostAnim > 0 ? Math.sin(ramp.boostAnim * Math.PI) * 4 : 0;

    ctx.save();
    ctx.translate(ramp.x, ramp.y);
    ctx.rotate(ramp.angle);

    // Shadow underneath downhill lip
    ctx.fillStyle = "rgba(18, 28, 10, 0.34)";
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 4, -h / 2 - 4, w + 2, h + 10, 6);
    ctx.fill();

    // Wooden ramp deck
    const deckGrad = ctx.createLinearGradient(0, h / 2, 0, -h / 2);
    deckGrad.addColorStop(0, "#8d5b32");
    deckGrad.addColorStop(0.55, "#b97f45");
    deckGrad.addColorStop(1, "#d9a462");
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.52, h / 2 + bump);
    ctx.lineTo(w * 0.52, h / 2 + bump);
    ctx.lineTo(w * 0.46, -h / 2 - bump);
    ctx.lineTo(-w * 0.46, -h / 2 - bump);
    ctx.closePath();
    ctx.fill();

    // Plank lines
    ctx.strokeStyle = "rgba(62, 34, 14, 0.4)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      const py = h / 2 - (h * i) / 4;
      const pw = w * (0.52 - 0.06 * (i / 4));
      ctx.beginPath();
      ctx.moveTo(-pw, py);
      ctx.lineTo(pw, py);
      ctx.stroke();
    }

    // Side rails
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h / 2);
    ctx.lineTo(-w * 0.44, -h / 2);
    ctx.moveTo(w * 0.5, h / 2);
    ctx.lineTo(w * 0.44, -h / 2);
    ctx.stroke();

    // Painted uphill boost chevrons
    ctx.strokeStyle = "rgba(255, 248, 214, 0.85)";
    ctx.lineWidth = 3 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < 2; i++) {
      const cy = 8 * s - i * 16 * s;
      ctx.beginPath();
      ctx.moveTo(-11 * s, cy + 5 * s);
      ctx.lineTo(0, cy - 4 * s);
      ctx.lineTo(11 * s, cy + 5 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTrashcan(ctx, tc) {
    const s = getPerspectiveScale(tc.y);
    const w = tc.width * s;
    const h = tc.height * s;
    const rattleX = tc.rattleTimer > 0 ? Math.sin(tc.rattleTimer * 55) * 4 * tc.rattleTimer : 0;
    const rattleRot = tc.rattleTimer > 0 ? Math.sin(tc.rattleTimer * 42) * 0.14 * tc.rattleTimer : 0;

    ctx.save();
    ctx.translate(tc.x + rattleX, tc.y);
    ctx.rotate(tc.angle + rattleRot);

    // Nearby dropped metal lid
    const lx = tc.lidOffsetX * s;
    const ly = tc.lidOffsetY * s;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(lx + 2, ly + 4, 17 * s, 9 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8d969d";
    ctx.beginPath();
    ctx.ellipse(lx, ly, 16 * s, 8.5 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5c646b";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = "#485057";
    ctx.beginPath();
    ctx.moveTo(lx - 5 * s, ly - 1 * s);
    ctx.lineTo(lx + 5 * s, ly + 1 * s);
    ctx.stroke();

    // Trashcan body shadow
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(4 * s, 4 * s, w * 0.56, h * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back tapered metal cylinder body lying down pointing slightly away
    const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    bodyGrad.addColorStop(0, "#687279");
    bodyGrad.addColorStop(0.32, "#c6cfd6");
    bodyGrad.addColorStop(0.68, "#939da5");
    bodyGrad.addColorStop(1, "#4f5860");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.52);
    ctx.lineTo(w * 0.42, -h * 0.52);
    ctx.lineTo(w * 0.54, h * 0.36);
    ctx.lineTo(-w * 0.54, h * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#3c434a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Metallic corrugation ribs
    ctx.strokeStyle = "rgba(45, 52, 58, 0.32)";
    ctx.lineWidth = 1.6 * s;
    for (let xOff = -0.3; xOff <= 0.31; xOff += 0.2) {
      ctx.beginPath();
      ctx.moveTo(w * xOff * 0.88, -h * 0.48);
      ctx.lineTo(w * xOff * 1.05, h * 0.34);
      ctx.stroke();
    }

    // Dark recessed circular opening facing the player (uphill +y)
    ctx.fillStyle = "#1f2428";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.34, w * 0.52, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Metallic rim ring
    ctx.strokeStyle = "#d5dde3";
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.34, w * 0.53, h * 0.265, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Target gleam inside rim
    ctx.strokeStyle = "rgba(255, 224, 130, 0.45)";
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.34, w * 0.44, h * 0.2, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Small floating point tag above can
    ctx.fillStyle = "rgba(35, 24, 14, 0.68)";
    ctx.beginPath();
    ctx.roundRect(-24 * s, -h * 0.72, 48 * s, 16 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = "#ffe58a";
    ctx.font = `bold ${Math.max(8, Math.round(10 * s))}px 'Trebuchet MS', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+250", 0, -h * 0.64);

    ctx.restore();
  }

  function drawTreeTrunk(ctx, tr) {
    const s = getPerspectiveScale(tr.y);
    const shake = tr.shakeTimer > 0 ? Math.sin(tr.shakeTimer * 48) * 5 * tr.shakeTimer : 0;
    const rw = tr.trunkRadius * s * 1.15;
    const th = 42 * s;

    ctx.save();
    ctx.translate(tr.x + shake, tr.y);

    // Ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(3 * s, 4 * s, rw * 1.5, rw * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bark trunk
    const barkGrad = ctx.createLinearGradient(-rw, 0, rw, 0);
    barkGrad.addColorStop(0, "#3b2314");
    barkGrad.addColorStop(0.45, "#6b4125");
    barkGrad.addColorStop(1, "#2f1b0f");
    ctx.fillStyle = barkGrad;
    ctx.beginPath();
    ctx.moveTo(-rw, 4 * s);
    ctx.lineTo(-rw * 0.68, -th);
    ctx.lineTo(rw * 0.68, -th);
    ctx.lineTo(rw, 4 * s);
    ctx.closePath();
    ctx.fill();

    // Slight flare roots
    ctx.strokeStyle = "#4b2d18";
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-rw * 0.7, -4 * s);
    ctx.lineTo(-rw * 1.15, 5 * s);
    ctx.moveTo(rw * 0.7, -4 * s);
    ctx.lineTo(rw * 1.15, 5 * s);
    ctx.stroke();

    ctx.restore();
  }

  function drawTreeCanopy(ctx, tr, time) {
    const s = getPerspectiveScale(tr.y);
    const shake = tr.shakeTimer > 0 ? Math.sin(tr.shakeTimer * 48) * 6 * tr.shakeTimer : 0;
    const sway = Math.sin(time * 1.4 + tr.id * 1.7) * 2.2 * s;
    const r = tr.canopyRadius * s * 1.05;

    ctx.save();
    ctx.translate(tr.x + shake + sway, tr.y - 44 * s);
    ctx.globalAlpha = 0.84;

    // Outer darker cluster
    ctx.fillStyle = "rgba(48, 22, 10, 0.35)";
    ctx.beginPath();
    ctx.arc(3 * s, 4 * s, r, 0, Math.PI * 2);
    ctx.fill();

    // Main autumn puff cluster
    ctx.fillStyle = tr.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.arc(-r * 0.48, r * 0.22, r * 0.62, 0, Math.PI * 2);
    ctx.arc(r * 0.48, r * 0.2, r * 0.6, 0, Math.PI * 2);
    ctx.arc(-r * 0.28, -r * 0.34, r * 0.56, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.3, r * 0.52, 0, Math.PI * 2);
    ctx.fill();

    // Top sunlit leaf highlight
    ctx.fillStyle = "rgba(255, 232, 148, 0.26)";
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.32, r * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPumpkin(ctx, p, isReady = false, time = 0) {
    const s = getPerspectiveScale(p.y);
    const airScale = 1 + p.z * 0.008;
    const rx = p.radius * p.rxFactor * s * airScale;
    const ry = p.radius * p.ryFactor * s * airScale;

    ctx.save();

    // Grounded contact shadow (stays at ground y, softens & shrinks slightly when airborne)
    const shadowFade = Math.max(0.14, 0.36 - p.z * 0.003);
    const shadowShrink = Math.max(0.55, 1 - p.z * 0.004);
    ctx.fillStyle = `rgba(18, 28, 10, ${shadowFade})`;
    ctx.beginPath();
    ctx.ellipse(p.x + p.z * 0.18, p.y + ry * 0.58 * shadowShrink, rx * 0.95 * shadowShrink, ry * 0.38 * shadowShrink, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ready pulse ring around active pumpkin
    if (isReady) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      ctx.strokeStyle = `rgba(255, 240, 165, ${0.42 + pulse * 0.35})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + ry * 0.22, rx * (1.28 + pulse * 0.1), ry * (0.65 + pulse * 0.06), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pumpkin body (elevated by z)
    ctx.translate(p.x, p.y - p.z * 0.85);
    ctx.rotate(p.rot);

    // Subtle rim gradient body
    const bodyGrad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.32, rx * 0.1, 0, 0, Math.max(rx, ry) * 1.15);
    bodyGrad.addColorStop(0, p.colorHi);
    bodyGrad.addColorStop(0.52, p.colorMain);
    bodyGrad.addColorStop(1, p.colorShade);
    ctx.fillStyle = bodyGrad;

    // Lobed silhouette
    ctx.beginPath();
    ctx.ellipse(-rx * 0.36, 0, rx * 0.62, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.ellipse(rx * 0.36, 0, rx * 0.62, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0, rx * 0.72, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rib seams
    ctx.strokeStyle = "rgba(85, 36, 8, 0.22)";
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.44, ry * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Outer gentle outline
    ctx.strokeStyle = "rgba(62, 26, 8, 0.28)";
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Woody stem
    ctx.fillStyle = "#5b4a26";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.14, -ry * 0.82);
    ctx.quadraticCurveTo(-rx * 0.04, -ry * 1.32, rx * 0.18, -ry * 1.24);
    ctx.lineTo(rx * 0.2, -ry * 1.04);
    ctx.quadraticCurveTo(rx * 0.08, -ry * 1.04, rx * 0.12, -ry * 0.8);
    ctx.closePath();
    ctx.fill();

    // Very faint soft bruise spot if pumpkin is secretly rotten (fair hint for observant kids!)
    if (p.isRotten && !p.hasBroken) {
      ctx.fillStyle = "rgba(74, 58, 30, 0.32)";
      ctx.beginPath();
      ctx.ellipse(rx * 0.28, ry * 0.18, rx * 0.24, ry * 0.18, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.32, -ry * 0.34, rx * 0.24, ry * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSlideTicks(ctx, p, isSliding, time) {
    const s = getPerspectiveScale(p.y);
    const offset = p.radius * p.rxFactor * s + 16 + (isSliding ? 4 : Math.sin(time * 4) * 2);
    const alpha = isSliding ? 0.92 : 0.6;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 244, 196, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Left chevron
    ctx.beginPath();
    ctx.moveTo(p.x - offset + 5, p.y - 7);
    ctx.lineTo(p.x - offset - 3, p.y);
    ctx.lineTo(p.x - offset + 5, p.y + 7);
    ctx.stroke();
    // Right chevron
    ctx.beginPath();
    ctx.moveTo(p.x + offset - 5, p.y - 7);
    ctx.lineTo(p.x + offset + 3, p.y);
    ctx.lineTo(p.x + offset - 5, p.y + 7);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlash(ctx, flash, time) {
    const s = getPerspectiveScale(flash.y) * 1.15;
    const isMoving = flash.state === "walking_to_target" || flash.state === "returning" || flash.state === "dodging";
    const bob = isMoving ? Math.abs(Math.sin(flash.walkPhase * 8)) * 4 * s : Math.sin(time * 2.6) * 1.2 * s;
    const legSwing = isMoving ? Math.sin(flash.walkPhase * 8) * 6 * s : 0;

    ctx.save();
    ctx.translate(flash.x, flash.y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 4 * s, 14 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob - flash.hopZ * s);
    if (flash.state === "bonked") {
      ctx.rotate(Math.sin(time * 25) * 0.28);
    }

    // Boots & khaki legs
    ctx.strokeStyle = "#9b8766";
    ctx.lineWidth = 6 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5 * s, -12 * s);
    ctx.lineTo(-5 * s + legSwing * 0.5, -1 * s);
    ctx.moveTo(5 * s, -12 * s);
    ctx.lineTo(5 * s - legSwing * 0.5, -1 * s);
    ctx.stroke();

    ctx.fillStyle = "#3c2818";
    ctx.beginPath();
    ctx.ellipse(-5 * s + legSwing * 0.5, 1 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(5 * s - legSwing * 0.5, 1 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red/blue plaid flannel torso
    ctx.fillStyle = "#b9332b";
    ctx.beginPath();
    ctx.roundRect(-12 * s, -32 * s, 24 * s, 22 * s, 6 * s);
    ctx.fill();
    ctx.strokeStyle = "#2c466e";
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(-11 * s, -22 * s);
    ctx.lineTo(11 * s, -22 * s);
    ctx.moveTo(0, -31 * s);
    ctx.lineTo(0, -11 * s);
    ctx.stroke();

    // Arms (waving when adjusting or dodging)
    const armRaise = flash.state === "adjusting" || flash.state === "dodging" ? -12 * s : 2 * s;
    ctx.strokeStyle = "#b9332b";
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(-11 * s, -26 * s);
    ctx.lineTo(-18 * s, -18 * s + armRaise * 0.6);
    ctx.moveTo(11 * s, -26 * s);
    ctx.lineTo(18 * s, -18 * s + armRaise);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#f2c9a6";
    ctx.beginPath();
    ctx.arc(0, -40 * s, 10.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Grey mustache
    ctx.fillStyle = "#d9d7d2";
    ctx.beginPath();
    ctx.ellipse(-2.5 * s, -36.5 * s, 3.8 * s, 1.8 * s, -0.15, 0, Math.PI * 2);
    ctx.ellipse(2.5 * s, -36.5 * s, 3.8 * s, 1.8 * s, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#2c1a10";
    ctx.beginPath();
    ctx.arc(-3.5 * s, -41 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.arc(3.5 * s, -41 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();

    // Silver metal slightly rectangular glasses
    ctx.fillStyle = "rgba(225, 245, 255, 0.3)";
    ctx.beginPath();
    ctx.roundRect(-7.2 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.roundRect(1.0 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.fill();

    // Subtle metallic backing stroke so silver pops cleanly against skin
    ctx.strokeStyle = "#7c8791";
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.roundRect(-7.2 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.roundRect(1.0 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.stroke();

    // Bright silver frames, nose bridge, and temples
    ctx.strokeStyle = "#e2e8ee";
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath();
    ctx.roundRect(-7.2 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.roundRect(1.0 * s, -43.5 * s, 6.2 * s, 4.6 * s, 1.3 * s);
    ctx.moveTo(-1.0 * s, -41.4 * s);
    ctx.lineTo(1.0 * s, -41.4 * s);
    ctx.moveTo(-7.2 * s, -41.6 * s);
    ctx.lineTo(-10.2 * s, -42.2 * s);
    ctx.moveTo(7.2 * s, -41.6 * s);
    ctx.lineTo(10.2 * s, -42.2 * s);
    ctx.stroke();

    // Knit cap (ribbed cuffed beanie)
    ctx.fillStyle = "#356638";
    ctx.beginPath();
    ctx.moveTo(-10.8 * s, -45 * s);
    ctx.quadraticCurveTo(-10.8 * s, -55.5 * s, 0, -55.5 * s);
    ctx.quadraticCurveTo(10.8 * s, -55.5 * s, 10.8 * s, -45 * s);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical knit ribs on dome
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.1 * s;
    for (let rx = -6; rx <= 6; rx += 3) {
      ctx.beginPath();
      ctx.moveTo(rx * s * 1.15, -46.8 * s);
      ctx.quadraticCurveTo(rx * s * 0.75, -52 * s, rx * s * 0.3, -55 * s);
      ctx.stroke();
    }

    // Folded ribbed cuff band
    ctx.fillStyle = "#274e2a";
    ctx.beginPath();
    ctx.roundRect(-11.4 * s, -47.2 * s, 22.8 * s, 4.8 * s, 2.2 * s);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.0 * s;
    ctx.beginPath();
    for (let cx = -8.5; cx <= 8.6; cx += 3.4) {
      ctx.moveTo(cx * s, -46.6 * s);
      ctx.lineTo(cx * s, -43.0 * s);
    }
    ctx.stroke();

    // Small label tag under idle Flash
    if (flash.state === "idle_sideline") {
      ctx.fillStyle = "rgba(35, 22, 12, 0.62)";
      ctx.beginPath();
      ctx.roundRect(-20 * s, 5 * s, 40 * s, 13 * s, 5 * s);
      ctx.fill();
      ctx.fillStyle = "#fff5e1";
      ctx.font = `bold ${Math.max(7, Math.round(9 * s))}px 'Trebuchet MS', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FLASH", 0, 11.5 * s);
    }

    ctx.restore();
  }

  function drawWildlife(ctx, animal, time) {
    const s = getPerspectiveScale(animal.y) * 1.08;
    const bounce = Math.abs(Math.sin(animal.phase * 10)) * 5 * s + animal.hopZ;

    ctx.save();
    ctx.translate(animal.x, animal.y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.beginPath();
    ctx.ellipse(0, 4 * s, (animal.type === "deer" ? 20 : 14) * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bounce);
    ctx.scale(animal.dir, 1);

    if (animal.type === "deer") {
      const leg = Math.sin(animal.phase * 10) * 6 * s;
      // Legs
      ctx.strokeStyle = "#8f6239";
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, -12 * s);
      ctx.lineTo(-10 * s - leg, 1 * s);
      ctx.moveTo(-6 * s, -12 * s);
      ctx.lineTo(-6 * s + leg, 1 * s);
      ctx.moveTo(9 * s, -12 * s);
      ctx.lineTo(9 * s + leg, 1 * s);
      ctx.moveTo(13 * s, -12 * s);
      ctx.lineTo(13 * s - leg, 1 * s);
      ctx.stroke();

      // White tail
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(-18 * s, -19 * s, 5 * s, 4 * s, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Tan body
      ctx.fillStyle = "#b57d47";
      ctx.beginPath();
      ctx.ellipse(0, -16 * s, 17 * s, 9.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Neck & head
      ctx.strokeStyle = "#b57d47";
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(12 * s, -19 * s);
      ctx.lineTo(19 * s, -32 * s);
      ctx.stroke();

      ctx.fillStyle = "#b57d47";
      ctx.beginPath();
      ctx.ellipse(22 * s, -34 * s, 8 * s, 5 * s, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Nose & eye
      ctx.fillStyle = "#2b1c12";
      ctx.beginPath();
      ctx.arc(29 * s, -33 * s, 2 * s, 0, Math.PI * 2);
      ctx.arc(22 * s, -35 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();

      // Small antlers
      ctx.strokeStyle = "#6e4e2f";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(18 * s, -38 * s);
      ctx.lineTo(14 * s, -47 * s);
      ctx.moveTo(16 * s, -43 * s);
      ctx.lineTo(20 * s, -46 * s);
      ctx.moveTo(20 * s, -38 * s);
      ctx.lineTo(22 * s, -46 * s);
      ctx.stroke();
    } else {
      // Wild Turkey
      const leg = Math.sin(animal.phase * 12) * 3.5 * s;
      // Fanned tail feathers
      const featherColors = ["#8f3a1c", "#d67d22", "#592b18", "#e5a62a", "#8f3a1c"];
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = featherColors[i];
        ctx.save();
        ctx.translate(-8 * s, -14 * s);
        ctx.rotate(-0.9 + i * 0.34);
        ctx.beginPath();
        ctx.ellipse(-9 * s, 0, 11 * s, 4.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Legs
      ctx.strokeStyle = "#d9922b";
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-2 * s, -8 * s);
      ctx.lineTo(-2 * s + leg, 1 * s);
      ctx.moveTo(4 * s, -8 * s);
      ctx.lineTo(4 * s - leg, 1 * s);
      ctx.stroke();

      // Plump body
      ctx.fillStyle = "#4c3222";
      ctx.beginPath();
      ctx.ellipse(2 * s, -12 * s, 12.5 * s, 9.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Neck & head
      ctx.strokeStyle = "#4c3222";
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(10 * s, -17 * s);
      ctx.lineTo(13 * s, -27 * s);
      ctx.stroke();

      ctx.fillStyle = "#d84836";
      ctx.beginPath();
      ctx.arc(14 * s, -28 * s, 4.8 * s, 0, Math.PI * 2);
      ctx.fill();

      // Red wattle & yellow beak
      ctx.fillStyle = "#e82b2b";
      ctx.beginPath();
      ctx.ellipse(17 * s, -24 * s, 2.2 * s, 3.8 * s, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f2bd2e";
      ctx.beginPath();
      ctx.moveTo(18 * s, -29 * s);
      ctx.lineTo(24 * s, -27.5 * s);
      ctx.lineTo(18 * s, -26 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#1f140d";
      ctx.beginPath();
      ctx.arc(15.5 * s, -29 * s, 1.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawWildlifeTelegraph(ctx, animal, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 16);
    const x = animal.dir === 1 ? 24 : W - 24;
    const y = animal.y - 12;
    ctx.save();
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.fillStyle = "#b8332a";
    ctx.strokeStyle = "#fff5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(animal.type === "deer" ? "🦌" : "🦃", x, y + 1);
    ctx.restore();
  }

  function drawSchoonerTelegraph(ctx, schooner, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 16);
    const x = schooner.dir === 1 ? 26 : W - 26;
    const y = schooner.y - 18;
    ctx.save();
    ctx.globalAlpha = 0.6 + pulse * 0.4;
    ctx.fillStyle = "#841617";
    ctx.strokeStyle = "#fdf9d8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold 11px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = "#fdf9d8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OU", x, y + 0.5);
    ctx.restore();
  }

  function drawSoonerSchooner(ctx, sc, time) {
    const s = getPerspectiveScale(sc.y) * 1.1;
    const bounce = Math.abs(Math.sin(sc.phase * 9)) * 2.8 * s;
    const wobble = sc.wobbleTimer > 0 ? Math.sin(sc.wobbleTimer * 40) * 0.14 * sc.wobbleTimer : 0;

    ctx.save();
    ctx.translate(sc.x, sc.y);
    ctx.scale(sc.dir, 1);

    // Ground shadow
    ctx.fillStyle = "rgba(18, 28, 10, 0.34)";
    ctx.beginPath();
    ctx.ellipse(2 * s, 5 * s, 52 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bounce);
    ctx.rotate(wobble);

    // ---- Two white ponies (Boomer & Sooner) ahead of wagon ----
    for (let pIdx = 0; pIdx < 2; pIdx++) {
      const px = (pIdx === 0 ? 30 : 44) * s;
      const py = (pIdx === 0 ? -4 : -1) * s;
      const leg = Math.sin(sc.phase * 14 + pIdx * 1.8) * 5 * s;

      // Crimson harness straps connecting ponies to wagon tongue
      ctx.strokeStyle = "#841617";
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(12 * s, -8 * s);
      ctx.lineTo(px, py - 11 * s);
      ctx.stroke();

      // Legs
      ctx.strokeStyle = "#ebe6da";
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px - 6 * s, py - 7 * s);
      ctx.lineTo(px - 6 * s - leg, py + 2 * s);
      ctx.moveTo(px + 6 * s, py - 7 * s);
      ctx.lineTo(px + 6 * s + leg, py + 2 * s);
      ctx.stroke();

      // Tail
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(px - 9 * s, py - 12 * s);
      ctx.quadraticCurveTo(px - 15 * s, py - 9 * s, px - 13 * s, py - 3 * s);
      ctx.stroke();

      // Body
      ctx.fillStyle = "#f9f6ee";
      ctx.strokeStyle = "#c9c1af";
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.ellipse(px, py - 11 * s, 9.5 * s, 5.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Neck & head
      ctx.fillStyle = "#f9f6ee";
      ctx.beginPath();
      ctx.moveTo(px + 5 * s, py - 14 * s);
      ctx.lineTo(px + 10 * s, py - 24 * s);
      ctx.lineTo(px + 15 * s, py - 20 * s);
      ctx.lineTo(px + 9 * s, py - 11 * s);
      ctx.closePath();
      ctx.fill();

      // Crimson saddle blanket accent
      ctx.fillStyle = "#841617";
      ctx.fillRect(px - 3 * s, py - 16 * s, 6 * s, 4 * s);
    }

    // ---- Crimson wagon bed ----
    ctx.fillStyle = "#841617";
    ctx.strokeStyle = "#4d0b0c";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.roundRect(-36 * s, -20 * s, 50 * s, 14 * s, 3 * s);
    ctx.fill();
    ctx.stroke();

    // Cream trim stripe along wagon bed
    ctx.fillStyle = "#fdf9d8";
    ctx.fillRect(-35 * s, -15 * s, 48 * s, 2.5 * s);

    // ---- White/cream arched covered-wagon canvas top ----
    const topGrad = ctx.createLinearGradient(0, -48 * s, 0, -20 * s);
    topGrad.addColorStop(0, "#ffffff");
    topGrad.addColorStop(0.7, "#f7f1e1");
    topGrad.addColorStop(1, "#dfd6c0");
    ctx.fillStyle = topGrad;
    ctx.strokeStyle = "#b8ae96";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(-38 * s, -19 * s);
    ctx.quadraticCurveTo(-40 * s, -47 * s, -11 * s, -47 * s);
    ctx.quadraticCurveTo(18 * s, -47 * s, 16 * s, -19 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved rib seams on canvas
    ctx.strokeStyle = "rgba(130, 118, 95, 0.35)";
    ctx.lineWidth = 1.2 * s;
    for (const rx of [-24, -11, 2]) {
      ctx.beginPath();
      ctx.moveTo(rx * s, -19 * s);
      ctx.quadraticCurveTo(rx * s, -45 * s, (rx + 1) * s, -46 * s);
      ctx.stroke();
    }

    // Crisp un-flipped "OU" emblem on side of canvas
    ctx.save();
    ctx.translate(-11 * s, -32 * s);
    ctx.scale(sc.dir, 1);
    ctx.fillStyle = "#841617";
    ctx.font = `900 ${Math.round(14 * s)}px 'Trebuchet MS', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OU", 0, 0);
    ctx.restore();

    // ---- Spoked wagon wheels ----
    const wheels = [{ wx: -24 * s, wr: 10.5 * s }, { wx: 4 * s, wr: 9 * s }];
    for (const w of wheels) {
      ctx.save();
      ctx.translate(w.wx, -4 * s);
      ctx.rotate(sc.wheelAngle);
      ctx.strokeStyle = "#4d0b0c";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.arc(0, 0, w.wr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#fdf9d8";
      ctx.lineWidth = 1.3 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * w.wr, Math.sin(a) * w.wr);
        ctx.stroke();
      }
      ctx.fillStyle = "#841617";
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCommodoreBoat(ctx, boat, time) {
    const bob = Math.sin(time * 4 + boat.phase) * 2.2;
    const rock = boat.rockTimer > 0 ? Math.sin(boat.rockTimer * 28) * 0.22 * boat.rockTimer : Math.sin(time * 3) * 0.04;

    ctx.save();
    ctx.translate(boat.x, boat.y + bob);
    ctx.rotate(rock);

    // Water wake trailing behind stern
    ctx.strokeStyle = "rgba(232, 250, 255, 0.72)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-boat.dir * 26, 7);
    ctx.lineTo(-boat.dir * 48, 3);
    ctx.moveTo(-boat.dir * 24, 11);
    ctx.lineTo(-boat.dir * 52, 13);
    ctx.stroke();

    ctx.scale(boat.dir, 1);

    // Wooden sailboat hull (Vanderbilt black & gold)
    ctx.fillStyle = "#1d1a16";
    ctx.strokeStyle = "#cfb53b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(30, 0);
    ctx.lineTo(20, 12);
    ctx.lineTo(-20, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold trim line
    ctx.strokeStyle = "#f2d665";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.lineTo(26, 4);
    ctx.stroke();

    // Cute Commodore at the stern
    ctx.fillStyle = "#191c24";
    ctx.fillRect(-20, -14, 10, 14);
    ctx.fillStyle = "#cfb53b"; // gold epaulets
    ctx.fillRect(-21, -14, 12, 3);
    ctx.fillStyle = "#f2c9a6"; // head
    ctx.beginPath();
    ctx.arc(-15, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    // Admiral bicorne hat
    ctx.fillStyle = "#15171d";
    ctx.strokeStyle = "#cfb53b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-24, -20);
    ctx.quadraticCurveTo(-15, -31, -6, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall mast
    ctx.strokeStyle = "#6e4b2a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(2, -46);
    ctx.stroke();

    // Billowing cream/gold sail
    ctx.fillStyle = "#faf3de";
    ctx.strokeStyle = "#cfb53b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(3, -44);
    ctx.quadraticCurveTo(28, -26, 26, -6);
    ctx.lineTo(3, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Un-flipped bold Vanderbilt "V" emblem on sail
    ctx.save();
    ctx.translate(13, -21);
    ctx.scale(boat.dir, 1);
    ctx.font = "900 15px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = "#cfb53b";
    ctx.strokeText("V", 0, 0);
    ctx.fillStyle = "#141210";
    ctx.fillText("V", 0, 0);
    ctx.restore();

    ctx.restore();
  }

  function drawGator(ctx, gator, time) {
    const rise = Chunkin.clamp(gator.surfaceTimer / 0.35, 0, 1);
    let sink = 0;
    let jaw = 0.78 + Math.sin(time * 5.5) * 0.08;
    let hasPumpkin = false;

    if (gator.state === "chomping") {
      const t = gator.chompTimer;
      if (t < 0.14) {
        // Sharp snap shut on the pumpkin!
        const p = t / 0.14;
        jaw = 0.85 * (1 - p);
        hasPumpkin = true;
      } else if (t < 1.0) {
        // Two happy chew chomps
        const c = (t - 0.14) / 0.86;
        jaw = Math.abs(Math.sin(c * Math.PI * 2.5)) * 0.24;
        hasPumpkin = false;
      } else {
        // Submerge smoothly back into the creek
        sink = Chunkin.clamp((t - 1.0) / 0.85, 0, 1);
        jaw = 0.06;
      }
    }

    const vis = rise * (1 - sink);
    if (vis <= 0.02) return;

    const bob = Math.sin(time * 3.8 + gator.phase) * 1.8;
    const drawY = gator.y + (1 - vis) * 26 + bob;

    ctx.save();
    ctx.translate(gator.x, drawY);
    ctx.globalAlpha = Math.min(1, vis * 1.4);

    // Subtle waterline foam band behind lower body
    ctx.fillStyle = "rgba(225, 248, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-6 * gator.dir, 10, 56, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mirror horizontally so gator faces gator.dir, angled slightly toward the hill
    ctx.scale(gator.dir, 1);
    ctx.rotate(0.14);

    const tailWag = Math.sin(time * 4.5 + gator.phase) * 4;

    // Undulating scaly tail extending behind torso
    ctx.fillStyle = "#226b32";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-48, -8 + tailWag, -70, 2 + tailWag * 1.4);
    ctx.quadraticCurveTo(-46, 12 + tailWag * 0.6, -20, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark-green dorsal scute ridges along tail and back
    ctx.fillStyle = "#174d23";
    for (const [rx, ry, rw] of [[-54, -2 + tailWag * 0.8, 3.8], [-42, -5 + tailWag * 0.5, 4.4], [-30, -7, 4.8], [-16, -9, 5.2], [-4, -9, 5]]) {
      ctx.beginPath();
      ctx.moveTo(rx - rw, ry + 4);
      ctx.lineTo(rx, ry - 4);
      ctx.lineTo(rx + rw, ry + 4);
      ctx.closePath();
      ctx.fill();
    }

    // Back & torso (side profile)
    ctx.fillStyle = "#267c3a";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-6, 1, 26, 10.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pale yellow-green belly scales
    ctx.fillStyle = "#8bc96e";
    ctx.beginPath();
    ctx.ellipse(-4, 6.5, 22, 4.5, -0.03, 0, Math.PI * 2);
    ctx.fill();

    // Peeking front webbed foot
    ctx.fillStyle = "#226b32";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(2, 10, 7.5, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pink/crimson mouth interior visible when open
    if (jaw > 0.12) {
      ctx.fillStyle = "#a8333a";
      ctx.beginPath();
      ctx.moveTo(6, -1);
      ctx.lineTo(34, -Math.sin(jaw) * 18);
      ctx.lineTo(32, Math.sin(jaw) * 14 + 4);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
    }

    // Pumpkin held inside jaws during the snap
    if (hasPumpkin) {
      ctx.fillStyle = gator.pumpkinColorMain;
      ctx.strokeStyle = gator.pumpkinColorShade;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(26, -1, 10.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hinged lower jaw
    ctx.save();
    ctx.translate(6, 3);
    ctx.rotate(jaw * 0.42);
    ctx.fillStyle = "#246c33";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -3);
    ctx.lineTo(32, -2);
    ctx.quadraticCurveTo(36, 2, 30, 5);
    ctx.lineTo(-2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pale chin
    ctx.fillStyle = "#9ad17f";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(30, 2.5);
    ctx.lineTo(28, 5);
    ctx.lineTo(0, 5.5);
    ctx.closePath();
    ctx.fill();
    // Lower white teeth
    ctx.fillStyle = "#fffdf2";
    for (let tx = 8; tx <= 29; tx += 5.5) {
      ctx.beginPath();
      ctx.moveTo(tx - 1.8, -2);
      ctx.lineTo(tx, -6.5);
      ctx.lineTo(tx + 1.8, -2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Hinged upper snout & head (angled profile)
    ctx.save();
    ctx.translate(6, -1);
    ctx.rotate(-jaw * 0.56);
    ctx.fillStyle = "#2e8b42";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.lineTo(-6, -7);
    ctx.quadraticCurveTo(4, -14, 14, -7); // raised alligator eye bump ridge
    ctx.lineTo(34, -5);
    ctx.quadraticCurveTo(40, -2, 36, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Snout tip bump & nostril
    ctx.fillStyle = "#14421e";
    ctx.beginPath();
    ctx.arc(32.5, -3.2, 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Upper white teeth
    ctx.fillStyle = "#fffdf2";
    for (let tx = 7; tx <= 31; tx += 5.5) {
      ctx.beginPath();
      ctx.moveTo(tx - 2.0, 2.2);
      ctx.lineTo(tx, 7.2);
      ctx.lineTo(tx + 2.0, 2.2);
      ctx.closePath();
      ctx.fill();
    }

    // Bright yellow Florida eye & vertical slit pupil
    ctx.fillStyle = "#ffe54c";
    ctx.strokeStyle = "#14421e";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(6.5, -8.5, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#142412";
    ctx.beginPath();
    ctx.ellipse(7.2, -8.5, 1.2, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Foreground rippling water foam strip (half-submerged look)
    ctx.strokeStyle = "rgba(232, 250, 255, 0.78)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-48, 9);
    ctx.quadraticCurveTo(-24, 12, 0, 10);
    ctx.quadraticCurveTo(22, 13, 38, 9);
    ctx.stroke();

    ctx.restore();
  }

  function drawCardinal(ctx, bird) {
    const dir = bird.vx >= 0 ? 1 : -1;
    const tilt = Chunkin.clamp(Math.atan2(bird.vy, Math.abs(bird.vx) + 45) * 0.45, -0.45, 0.5);
    const flap = Math.sin(bird.wingPhase);
    const sc = getPerspectiveScale(bird.y) * 1.45 * bird.size;

    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.scale(dir * sc, sc);
    ctx.rotate(tilt);

    // Tail feathers (pointed red)
    ctx.fillStyle = "#b00f13";
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-20, -2);
    ctx.lineTo(-19, 5);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();

    // Far wing (behind body)
    ctx.fillStyle = "#9d0d11";
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.quadraticCurveTo(-8, -14 - flap * 9, 4, -8 - flap * 12);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();

    // Plump Louisville red body
    ctx.fillStyle = "#d41317";
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head + pointed cardinal crest
    ctx.fillStyle = "#d41317";
    ctx.beginPath();
    ctx.arc(8, -4.5, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -7.5);
    ctx.lineTo(7, -15.5);
    ctx.lineTo(10.5, -8.5);
    ctx.closePath();
    ctx.fill();

    // Black face mask
    ctx.fillStyle = "#181414";
    ctx.beginPath();
    ctx.ellipse(11.4, -4.2, 3.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye glint
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(10.6, -5.2, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Bright orange-gold beak
    ctx.fillStyle = "#f5a623";
    ctx.beginPath();
    ctx.moveTo(13.2, -5.6);
    ctx.lineTo(19, -3.5);
    ctx.lineTo(13.2, -1.8);
    ctx.closePath();
    ctx.fill();

    // Near flapping wing (bright red with dark tip)
    ctx.fillStyle = "#e31b20";
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.quadraticCurveTo(-7, -12 + flap * 13, 5, -5 + flap * 16);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#181414";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.restore();
  }

  function drawSpeechBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = "bold 12px 'Trebuchet MS', sans-serif";
    const padX = 10;
    const tw = ctx.measureText(text).width;
    const bw = tw + padX * 2;
    const bh = 24;
    const bx = Chunkin.clamp(x - bw / 2, 10, W - bw - 10);
    const by = Chunkin.clamp(y - bh, 18, H - bh - 18);

    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "#4b2c17";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    // Tail pointer
    const tx = Chunkin.clamp(x, bx + 10, bx + bw - 10);
    ctx.beginPath();
    ctx.moveTo(tx - 5, by + bh - 1);
    ctx.lineTo(tx, by + bh + 7);
    ctx.lineTo(tx + 5, by + bh - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#2c1a10";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.translate(pt.x, pt.y - (pt.z || 0));
      ctx.rotate(pt.rot || 0);
      ctx.fillStyle = pt.color;

      if (pt.shape === "seed") {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.1, pt.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === "chunk") {
        ctx.beginPath();
        ctx.roundRect(-pt.size, -pt.size * 0.72, pt.size * 2, pt.size * 1.44, 3);
        ctx.fill();
        ctx.strokeStyle = "rgba(65,25,8,0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (pt.shape === "star") {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          const r1 = pt.size * 1.3;
          const r2 = pt.size * 0.55;
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          const b = a + Math.PI / 5;
          ctx.lineTo(Math.cos(b) * r2, Math.sin(b) * r2);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFallingLeaves(ctx, leaves, time) {
    for (const leaf of leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot + Math.sin(time * 2 + leaf.phase) * 0.45);
      ctx.fillStyle = leaf.color;
      ctx.globalAlpha = leaf.alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPopups(ctx, popups) {
    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.alpha);
      ctx.font = `900 ${pop.size || 19}px 'Trebuchet MS', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = "rgba(28, 14, 6, 0.85)";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color || "#ffe58a";
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  // ==================== BONUS ROUND: HOT CHOCOLATE WITH MIMZY ====================
  function drawBonusScene(ctx, bonus, time) {
    // 1. Warm cozy kitchen/den wall paneling (lighter upper band for dark-hair contrast)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
    wallGrad.addColorStop(0, "#6b4228");
    wallGrad.addColorStop(0.58, "#825132");
    wallGrad.addColorStop(1, "#422515");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical wainscoting strips
    ctx.strokeStyle = "rgba(255, 210, 165, 0.06)";
    ctx.lineWidth = 2;
    for (let x = 30; x < W; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // 2. Twilight window looking out at the autumn woods
    drawCozyWindow(ctx, time);

    // 3. Soft fireplace glow on bottom-right background
    const glow = ctx.createRadialGradient(W * 0.82, 520, 20, W * 0.82, 520, 210);
    const flicker = 0.24 + Math.sin(time * 9) * 0.04;
    glow.addColorStop(0, `rgba(255, 165, 65, ${flicker})`);
    glow.addColorStop(1, "rgba(255, 120, 30, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 300, W, 420);

    // Warm string lights along upper trim
    drawStringLights(ctx, time);

    // 4. Kitchen counter shelf behind Mimzy
    ctx.fillStyle = "#8a5633";
    ctx.fillRect(0, 164, W, 20);
    ctx.fillStyle = "#5c351d";
    ctx.fillRect(0, 184, W, 10);

    // 5. Mimzy tossing marshmallows
    drawMimzy(ctx, bonus.mimzy, time);

    // 6. Foreground tabletop strip beneath player's mug
    const tableGrad = ctx.createLinearGradient(0, 712, 0, H);
    tableGrad.addColorStop(0, "#754424");
    tableGrad.addColorStop(0.25, "#5a321a");
    tableGrad.addColorStop(1, "#351b0e");
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, 712, W, H - 712);
    ctx.fillStyle = "rgba(255, 224, 180, 0.14)";
    ctx.fillRect(0, 712, W, 3);

    // 7. Falling marshmallows
    for (const m of bonus.marshmallows) {
      drawMarshmallow(ctx, m);
    }

    // 8. Mug steam particles behind rim
    for (const st of bonus.steam) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, st.alpha);
      ctx.fillStyle = "#fff9f0";
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Player's Hot Chocolate Mug
    drawCocoaMug(ctx, bonus.mug, bonus.caughtVisuals, time);

    // 10. Bonus particles & popups
    drawParticles(ctx, bonus.particles);
    drawPopups(ctx, bonus.popups);

    // 11. Combo badge when >= 3
    if (bonus.combo >= 3) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 12) * 0.06;
      ctx.translate(W / 2, 232);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "rgba(255, 210, 82, 0.92)";
      ctx.strokeStyle = "#5c2f0e";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-64, -16, 128, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4d2208";
      ctx.font = "900 14px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`🔥 ${bonus.combo}x COMBO!`, 0, 1);
      ctx.restore();
    }
  }

  function drawCozyWindow(ctx, time) {
    ctx.save();
    const wx = 44;
    const wy = 248;
    const ww = 160;
    const wh = 195;

    // Dusk sky & silhouettes clipped inside window frame
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 10);
    ctx.clip();

    const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    sky.addColorStop(0, "#1c2240");
    sky.addColorStop(0.55, "#463156");
    sky.addColorStop(1, "#a85c3c");
    ctx.fillStyle = sky;
    ctx.fillRect(wx, wy, ww, wh);

    // Twinkling stars
    ctx.fillStyle = "rgba(255, 245, 210, 0.78)";
    for (let i = 0; i < 6; i++) {
      const sx = wx + 22 + i * 24;
      const sy = wy + 22 + (i % 3) * 24;
      const alpha = 0.4 + 0.6 * Math.sin(time * 2.5 + i * 1.9);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Silhouetted trees (separate paths so circles don't punch winding holes)
    ctx.fillStyle = "#22181c";
    ctx.beginPath();
    ctx.arc(wx + 32, wy + wh - 24, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx + 86, wy + wh - 12, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx + 136, wy + wh - 26, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Window panes & trim
    ctx.strokeStyle = "#f2dec2";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 10);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawStringLights(ctx, time) {
    ctx.save();
    ctx.strokeStyle = "#2b190f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.quadraticCurveTo(W * 0.25, 92, W * 0.5, 68);
    ctx.quadraticCurveTo(W * 0.75, 96, W, 62);
    ctx.stroke();

    const bulbs = [
      { x: 46, y: 74, c: "#ffcf5a" },
      { x: 112, y: 80, c: "#ff944d" },
      { x: 184, y: 75, c: "#ffe596" },
      { x: 256, y: 74, c: "#ff944d" },
      { x: 330, y: 82, c: "#ffcf5a" },
      { x: 398, y: 74, c: "#ffe596" }
    ];
    bulbs.forEach((b, i) => {
      const g = 0.75 + 0.25 * Math.sin(time * 3 + i * 1.4);
      ctx.globalAlpha = g * 0.3;
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(b.x, b.y + 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawMimzy(ctx, mimzy, time) {
    const bob = Math.sin(time * 4.2) * 2;
    const tossLift = mimzy.tossAnim > 0 ? Math.sin(mimzy.tossAnim * Math.PI) * 16 : 0;

    ctx.save();
    ctx.translate(mimzy.x, mimzy.y + bob);

    // Warm burgundy cardigan torso
    ctx.fillStyle = "#8a2f46";
    ctx.beginPath();
    ctx.roundRect(-24, -18, 48, 46, 14);
    ctx.fill();

    // Cozy cream apron
    ctx.fillStyle = "#f9f1e2";
    ctx.beginPath();
    ctx.roundRect(-14, -8, 28, 36, 6);
    ctx.fill();

    // Dark hair bun and back hair framing behind head
    ctx.fillStyle = "#26160e";
    ctx.beginPath();
    ctx.arc(0, -56, 12, 0, Math.PI * 2);
    ctx.arc(-16, -34, 6.5, 0, Math.PI * 2);
    ctx.arc(16, -34, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = "#f4cbb0";
    ctx.beginPath();
    ctx.arc(0, -34, 19, 0, Math.PI * 2);
    ctx.fill();

    // Dark hair bangs
    ctx.fillStyle = "#331e14";
    ctx.beginPath();
    ctx.arc(0, -40, 19, Math.PI * 1.02, -0.02);
    ctx.fill();

    // Twinkling eyes & warm smile
    ctx.fillStyle = "#2c1a10";
    ctx.beginPath();
    ctx.arc(-6.5, -33, 1.9, 0, Math.PI * 2);
    ctx.arc(6.5, -33, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#9c4338";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -28, 7, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    // Left arm holding marshmallow bag
    ctx.strokeStyle = "#8a2f46";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-32, 12);
    ctx.stroke();
    ctx.fillStyle = "#e6f2ff";
    ctx.strokeStyle = "#6ca1cc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-42, 4, 20, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Right arm tossing marshmallow
    ctx.strokeStyle = "#8a2f46";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(30, 8 - tossLift);
    ctx.stroke();
    ctx.fillStyle = "#f4cbb0";
    ctx.beginPath();
    ctx.arc(31, 9 - tossLift, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Name tag
    ctx.fillStyle = "rgba(42, 22, 12, 0.72)";
    ctx.beginPath();
    ctx.roundRect(-24, 30, 48, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#ffe9b8";
    ctx.font = "bold 10px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MIMZY", 0, 38.5);

    ctx.restore();
  }

  function drawMarshmallow(ctx, m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);

    if (m.type === "golden") {
      // Soft golden sparkle halo
      ctx.fillStyle = "rgba(255, 215, 70, 0.3)";
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const rw = m.radius * 1.15;
    const rh = m.radius * 0.92;
    const grad = ctx.createLinearGradient(-rw, -rh, rw, rh);
    if (m.type === "golden") {
      grad.addColorStop(0, "#fff8d6");
      grad.addColorStop(0.55, "#ffd56b");
      grad.addColorStop(1, "#c98324");
    } else if (m.type === "jumbo") {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.7, "#f5f0e8");
      grad.addColorStop(1, "#dfd5c8");
    } else {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(1, "#e8dfd5");
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = m.type === "golden" ? "#a66210" : "rgba(110, 82, 60, 0.32)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-rw, -rh, rw * 2, rh * 2, rh * 0.65);
    ctx.fill();
    ctx.stroke();

    // Cute soft face glint on golden puff
    if (m.type === "golden") {
      ctx.fillStyle = "#fffdf0";
      ctx.beginPath();
      ctx.arc(-rw * 0.3, -rh * 0.25, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCocoaMug(ctx, mug, caughtVisuals, time) {
    const w = mug.width;
    const h = mug.height;
    const bounceY = mug.bounce > 0 ? Math.sin(mug.bounce * Math.PI) * 8 : 0;

    ctx.save();
    ctx.translate(mug.x, mug.y + bounceY);
    ctx.rotate(mug.tilt);

    // Shadow on table
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.52, w * 0.55, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic handle on the right
    ctx.strokeStyle = "#d95b2b";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(w * 0.48, 2, 19, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = "#f28b52";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.49, -1, 19, -Math.PI * 0.34, Math.PI * 0.1);
    ctx.stroke();

    // Mug body
    const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    bodyGrad.addColorStop(0, "#b83f18");
    bodyGrad.addColorStop(0.28, "#f07c3e");
    bodyGrad.addColorStop(0.68, "#d95b2b");
    bodyGrad.addColorStop(1, "#8e2d10");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.36);
    ctx.lineTo(w * 0.48, -h * 0.36);
    ctx.quadraticCurveTo(w * 0.47, h * 0.46, w * 0.34, h * 0.48);
    ctx.lineTo(-w * 0.34, h * 0.48);
    ctx.quadraticCurveTo(-w * 0.47, h * 0.46, -w * 0.48, -h * 0.36);
    ctx.closePath();
    ctx.fill();

    // Cozy cream stripe around mug
    ctx.fillStyle = "rgba(255, 245, 224, 0.88)";
    ctx.fillRect(-w * 0.46, 0, w * 0.92, 14);
    ctx.fillStyle = "#5c3018";
    ctx.font = "bold 9px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★ COCOA ★", 0, 7.5);

    // Cream rim oval
    ctx.fillStyle = "#f9efe0";
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.36, w * 0.49, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hot chocolate liquid surface
    const cocoaGrad = ctx.createRadialGradient(-8, -h * 0.37, 6, 0, -h * 0.36, w * 0.44);
    cocoaGrad.addColorStop(0, "#754224");
    cocoaGrad.addColorStop(1, "#3f1e0d");
    ctx.fillStyle = cocoaGrad;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.35, w * 0.43, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bobbing caught mini marshmallows inside the mug
    for (const cm of caughtVisuals) {
      const bob = Math.sin(time * 4.5 + cm.phase) * 1.4;
      ctx.fillStyle = cm.color;
      ctx.beginPath();
      ctx.roundRect(cm.ox - cm.r, -h * 0.36 + cm.oy + bob - cm.r * 0.65, cm.r * 2, cm.r * 1.3, 4);
      ctx.fill();
    }

    ctx.restore();
  }

  return {
    drawHillScene,
    drawBonusScene
  };
})();
