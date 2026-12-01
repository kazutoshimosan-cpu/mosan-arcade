// The two players in the chase, drawn in local coordinates measured from their feet.
window.Cast = (() => {
  const ink = '#222d32', cream = '#fff0bd', maize = '#f2ad41';
  const rust = '#b84f30', scarlet = '#df4c32', teal = '#65a9a1';
  const paths = new Map();

  function carved(ctx, outline, fill, border = ink, weight = 1.9) {
    let path = paths.get(outline);
    if (!path) {
      path = new Path2D(outline);
      paths.set(outline, path);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }

  function grain(ctx, outline, color, width = 1) {
    carved(ctx, outline, null, color, width);
  }

  function oval(ctx, x, y, rx, ry, color, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // An engraved feather is wider at its tip. Each one carries its own printed bands.
  function tailQuill(ctx, index) {
    const ground = ['#cd7040', '#e6a041', '#b85532'][index % 3];
    carved(ctx, 'M-1 2 Q-8 -21 -12 -49 Q-18 -75 -12 -85 Q-6 -96 2 -96 Q13 -95 15 -81 Q17 -66 9 -43 L2 2Z', ground);
    carved(ctx, 'M-13 -83 Q-2 -74 15 -80 Q16 -73 14 -67 Q0 -61 -14 -70Z', ink, null);
    carved(ctx, 'M-13 -83 Q0 -78 15 -84 L15 -79 Q1 -71 -14 -78Z', cream, null);
    carved(ctx, 'M-13 -68 Q0 -59 13 -65 L12 -58 Q0 -52 -12 -60Z', index % 3 === 0 ? teal : '#d5723c', null);
    carved(ctx, 'M-11 -55 Q1 -47 10 -53 L9 -47 Q1 -40 -10 -48Z', '#7d4a36', null);
    carved(ctx, 'M-5 -87 Q-1 -94 5 -90 Q7 -87 7 -84 Q1 -84 -5 -87Z', '#f3c16c', null);
    carved(ctx, 'M-2 0 Q-1 -24 0 -42 L2 -74 Q3 -47 2 -35 L1 0Z', '#ecbd71', null);
    grain(ctx, 'M-8 -41 L-1 -34 M-7 -33 L0 -26 M-6 -25 L0 -19 M3 -36 L9 -44 M3 -27 L8 -33', '#734531', 1);
    grain(ctx, 'M-8 -88 L-10 -83 M10 -89 L12 -85', '#884a2d', 1);
    carved(ctx, 'M-11 -81 L-7 -81 L-10 -76Z M-8 -80 L-4 -79 L-6 -75Z M6 -78 L8 -80 L7 -76Z M10 -79 L13 -81 L11 -77Z', '#c68e51', null);
    carved(ctx, 'M-11 -74 L-6 -70 L-10 -71Z M8 -70 L12 -74 L10 -69Z M-9 -63 L-4 -59 L-8 -60Z M6 -60 L11 -63 L9 -59Z', cream, null);
  }

  function turkeyTail(ctx, folded, beat) {
    ctx.save();
    ctx.translate(-11, -53);
    ctx.rotate(Math.sin(beat) * .018 - folded * .17);
    const angles = [-1.42, -1.19, -.94, -.71, -.47, -.23, .02, .25];
    angles.forEach((angle, index) => {
      ctx.save();
      ctx.rotate(angle - folded * (angle + 1.42) * .62);
      const size = .76 + .16 * Math.sin(index * .48);
      ctx.scale(.85, size);
      tailQuill(ctx, index);
      ctx.restore();
    });
    ctx.restore();
  }

  function birdFoot(ctx, hipX, lift, reach, shadow) {
    ctx.save();
    ctx.translate(hipX, -37);
    const kneeX = -5 + reach * .45, kneeY = 12 - lift * .2;
    const ankleX = reach, ankleY = 35 - lift;
    const leg = new Path2D();
    leg.moveTo(0, 0); leg.lineTo(kneeX, kneeY); leg.lineTo(ankleX, ankleY);
    leg.quadraticCurveTo(ankleX + 8, ankleY + .5, ankleX + 16, ankleY - 2);
    leg.moveTo(ankleX + 1, ankleY); leg.quadraticCurveTo(ankleX + 6, ankleY + 3, ankleX + 11, ankleY + 3);
    leg.moveTo(ankleX, ankleY); leg.lineTo(ankleX - 4.8, ankleY + 2);
    ctx.lineWidth = 4.2; ctx.strokeStyle = ink; ctx.stroke(leg);
    ctx.lineWidth = 2.2; ctx.strokeStyle = shadow ? '#ae7544' : '#e6a048'; ctx.stroke(leg);
    ctx.translate(ankleX, ankleY);
    carved(ctx, 'M13.8 -2 L18.6 -2.8 L16.5 -1.1 L14 -.8Z M9.7 2.5 L13.7 3.3 L11.9 4.4 L9.8 4.1Z', cream, ink, .6);
    ctx.restore();
  }

  function mantle(ctx) {
    carved(ctx, 'M-40 -76 Q-22 -91 0 -88 Q16 -89 27 -86 L34 -94 Q43 -99 48 -87 Q52 -77 43 -62 Q37 -43 19 -35 Q-1 -25 -22 -34 Q-36 -39 -44 -54 L-56 -60 L-48 -66 L-59 -70Z', '#35484b', ink, 2.7);
    carved(ctx, 'M-47 -67 Q-32 -50 -16 -51 Q5 -53 23 -70 Q22 -80 35 -84 Q48 -86 45 -72 Q38 -48 19 -37 Q-2 -27 -23 -36 Q-37 -41 -44 -55 L-53 -61Z', '#24353a', null);
    // Ventral contour feathers are little linocut crescents; the wing has long stiff primaries.
    carved(ctx, 'M6 -46 Q12 -46 17 -51 Q15 -45 8 -43Z M-4 -40 Q1 -39 6 -44 Q5 -39 0 -37Z M16 -53 Q21 -54 25 -60 Q25 -54 20 -51Z', '#789085', null);
    carved(ctx, 'M-19 -46 Q-16 -42 -12 -45 Q-15 -38 -19 -46Z M-10 -47 Q-6 -43 0 -48 Q-3 -41 -9 -43Z M1 -50 Q5 -46 12 -53 Q10 -46 4 -46Z M13 -56 Q18 -52 23 -59 Q22 -53 17 -51Z M23 -63 Q27 -59 32 -67 Q32 -60 27 -58Z', '#6c847b', null);
    carved(ctx, 'M-15 -38 Q-10 -35 -7 -38 Q-10 -33 -14 -35Z M-3 -54 Q2 -54 5 -59 Q4 -54 0 -52Z M29 -70 Q33 -69 36 -75 Q37 -70 32 -67Z', '#526e69', null);
    carved(ctx, 'M-47 -60 Q-36 -79 -20 -82 Q-2 -85 3 -75 Q8 -65 -9 -55 Q-19 -49 -41 -48 L-36 -54 L-52 -50 L-46 -57 L-56 -55Z', '#415b5a', ink, 2.1);
    carved(ctx, 'M-50 -55 Q-28 -67 -21 -69 Q-30 -57 -47 -53Z M-40 -52 Q-18 -64 -10 -67 Q-21 -54 -39 -50Z', '#acb69b', null);
    carved(ctx, 'M-36 -70 Q-29 -80 -20 -79 Q-25 -75 -36 -70Z M-23 -70 Q-15 -79 -5 -76 Q-10 -72 -23 -70Z M-13 -66 Q-7 -72 -1 -71 Q-4 -67 -13 -66Z', '#73958b', null);
    grain(ctx, 'M-34 -65 Q-26 -72 -21 -72 M-28 -62 Q-15 -70 -11 -70 M-5 -58 L2 -64', '#172e33', 1.5);
    carved(ctx, 'M-34 -70 Q-29 -73 -27 -72 L-33 -68Z M-27 -75 L-22 -78 L-24 -75Z M-14 -75 Q-10 -78 -7 -76 L-14 -73Z', '#b4b9a0', null);
  }

  function turkeyFace(ctx, worried, won) {
    // The caruncled neck turns into a turquoise crown and a long wedge of beak.
    carved(ctx, 'M16 -77 Q32 -87 32 -103 Q31 -117 40 -121 Q43 -129 51 -128 L48 -131 Q56 -131 59 -127 Q70 -127 73 -117 Q74 -107 67 -101 Q58 -96 49 -96 Q46 -86 45 -79 Q42 -66 29 -67 Q25 -75 16 -77Z', teal, ink, 2.25);
    carved(ctx, 'M32 -107 Q32 -94 27 -88 L21 -81 Q36 -82 41 -94 Q39 -88 38 -83 Q47 -90 49 -99 Q58 -101 64 -103 Q55 -102 50 -108 Q44 -104 36 -105Z', '#337773', null);
    carved(ctx, 'M37 -115 Q41 -124 47 -124 L43 -116Z M45 -117 Q49 -126 55 -125 L51 -118Z', '#afc8ac', null);
    carved(ctx, 'M67 -116 Q78 -118 87 -111 Q90 -108 90 -106 Q82 -109 69 -105 L64 -108Z', maize, ink, 1.8);
    carved(ctx, 'M68 -106 Q79 -108 87 -106 L78 -101 Q73 -100 68 -102Z', won ? '#c98434' : '#aa632f', ink, 1.45);
    grain(ctx, 'M72 -113 Q78 -114 82 -111', cream, 1.4);
    oval(ctx, 69.4, -112.2, 1.5, .9, '#705034', -.3);
    carved(ctx, 'M63 -121 Q69 -124 72 -119 Q72 -114 75 -111 Q78 -108 76 -105 Q72 -102 70 -107 Q70 -113 64 -114Z', scarlet, ink, 1.5);
    carved(ctx, 'M59 -103 Q63 -106 68 -104 Q70 -99 66 -95 Q60 -91 61 -85 Q63 -77 57 -77 Q52 -77 52 -84 Q51 -90 55 -96Z', '#d74437', ink, 1.7);
    carved(ctx, 'M59 -100 Q61 -102 65 -101 Q65 -99 60 -97 Q58 -94 57 -91 Q56 -97 59 -100Z', '#f17d50', null);
    carved(ctx, 'M48 -115 Q49 -123 56 -124 Q64 -125 65 -117 Q65 -109 58 -107 Q49 -106 48 -115Z', cream, ink, 1.65);
    oval(ctx, worried ? 59 : 59.8, -115.4, 3.3, 5, ink);
    oval(ctx, 60.7, -118, 1.1, 1.45, '#fff8d3');
    if (won) grain(ctx, 'M49 -120 Q55 -126 62 -122', ink, 1.6);
    else carved(ctx, worried ? 'M46 -124 Q51 -129 61 -128 L62 -126 Q55 -127 48 -121Z' : 'M47 -125 Q55 -129 64 -123 L64 -121 Q56 -124 49 -122Z', ink, null);
    oval(ctx, 44, -110, 1.8, 1.2, '#d3c7a2');
    oval(ctx, 47.8, -106.5, 1.1, .8, '#d3c7a2');
    carved(ctx, 'M36 -103 L41 -105 L38 -101Z M37 -98 L43 -102 L40 -97Z M40 -95 L45 -99 L43 -95Z', '#8bb7a6', null);
    carved(ctx, 'M27 -92 Q18 -96 11 -93 Q1 -88 -9 -90 L-4 -84 L-12 -79 Q6 -76 23 -85Z', '#c84333', ink, 1.7);
    carved(ctx, 'M23 -88 Q29 -91 35 -88 L45 -84 L38 -75 L31 -79 L24 -76 L20 -82Z', '#e55838', ink, 1.7);
    carved(ctx, 'M27 -85 Q34 -86 39 -82 L36 -79Z M1 -84 Q9 -87 15 -87 L5 -82Z', '#f4a454', null);
  }

  function turkey(ctx, x, footY, scale, pose = 'run', phase = 0) {
    ctx.save();
    ctx.translate(x, footY); ctx.scale(scale, scale);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const low = pose === 'duck', swift = pose === 'dash';
    const flying = pose === 'jump' || pose === 'hero';
    const resting = pose === 'win' || pose === 'caught';
    const beat = pose === 'hero' ? 1.24 : phase;
    const stride = resting ? 3 : Math.sin(beat) * (swift ? 29 : 23);
    if (low) {
      ctx.save();
      ctx.scale(1, .53);
      birdFoot(ctx, -10, 0, -16, true);
      birdFoot(ctx, 7, 0, 19, false);
      ctx.restore();
      ctx.translate(0, 24);
    } else {
      if (swift) ctx.transform(1, 0, -.12, .88, 0, 0);
      birdFoot(ctx, -10, flying ? 23 : Math.max(0, stride) * .63, flying ? -38 : -stride, true);
      birdFoot(ctx, 6, flying ? 7 : Math.max(0, -stride) * .63, flying ? 25 : stride, false);
    }
    const bob = pose === 'run' ? Math.cos(2 * beat) * 1.5 : 0;
    ctx.translate(0, bob);
    if (pose === 'caught') ctx.rotate(.055);
    turkeyTail(ctx, low || swift ? 1 : 0, beat);
    mantle(ctx);
    ctx.save();
    if (low || swift) {
      ctx.translate(25, -77);
      ctx.rotate(low ? .99 : .35);
      ctx.translate(-25, 77);
    } else if (resting) {
      ctx.translate(27, -76);
      ctx.rotate(pose === 'win' ? -.19 : .29);
      ctx.translate(-27, 76);
    }
    turkeyFace(ctx, pose === 'caught', pose === 'win');
    ctx.restore();
    ctx.restore();
  }

  function runningBoot(ctx, hipX, swing, lift, back) {
    ctx.save();
    ctx.translate(hipX, -72);
    const kneeX = swing * .46 + 8, kneeY = 24 - lift * .28;
    const footX = swing - 4, footY = 67 - lift;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.quadraticCurveTo(-13, 13, kneeX - 9, kneeY + 4);
    ctx.lineTo(footX - 7, footY - 8); ctx.lineTo(footX + 7, footY - 7);
    ctx.lineTo(kneeX + 8, kneeY + 2); ctx.quadraticCurveTo(15, 6, 11, -2);
    ctx.closePath(); ctx.fillStyle = back ? '#273b42' : '#3d5863'; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kneeX + 5, kneeY + 2);
    ctx.lineTo(footX + 4, footY - 13);
    ctx.lineTo(footX + 1, footY - 13);
    ctx.lineTo(kneeX + 2, kneeY + 5);
    ctx.fillStyle = back ? '#425962' : '#778b88'; ctx.fill();
    ctx.translate(footX, footY);
    carved(ctx, 'M-9 -19 L7 -17 L8 -7 Q11 -4 21 -4 Q30 -4 30 2 L26 4 L-10 3 L-11 -3Z', back ? '#473b32' : '#66503a', ink, 2.2);
    carved(ctx, 'M-11 -19 L8 -19 L8 -14 L-10 -15Z', '#b29360', ink, 1.4);
    grain(ctx, 'M-9 0 Q11 1 28 0', '#ba8e56', 1.3);
    ctx.restore();
  }

  function farmersFace(ctx) {
    carved(ctx, 'M-3 -167 Q-2 -183 8 -193 Q23 -204 37 -193 Q45 -190 46 -181 Q47 -176 53 -174 Q64 -170 62 -164 Q60 -160 53 -160 Q56 -153 50 -147 Q45 -141 37 -140 L33 -131 L14 -134 L7 -145Z', '#dc996b', ink, 2.4);
    carved(ctx, 'M0 -177 Q-6 -173 -3 -161 L2 -154 L5 -157 L8 -146 Q15 -141 21 -141 L24 -147 L17 -152 Q13 -157 11 -164 L13 -180Z', '#543d32', ink, 1.6);
    carved(ctx, 'M12 -174 Q5 -180 3 -173 Q1 -164 10 -161 Q16 -161 14 -167 Q12 -171 8 -170', '#dd9671', ink, 1.6);
    carved(ctx, 'M32 -184 Q36 -190 42 -187 L45 -183 L41 -181Z', '#543a30', null);
    carved(ctx, 'M32 -176 Q35 -184 42 -183 Q47 -182 45 -176 Q44 -172 38 -172Z', cream, ink, 1.6);
    oval(ctx, 41.6, -177, 2.4, 3.8, ink);
    carved(ctx, 'M29 -185 Q33 -192 43 -188 L46 -184 L41 -185 L32 -182Z', ink, null);
    carved(ctx, 'M47 -177 Q50 -173 57 -172 Q62 -170 62 -167 Q60 -163 55 -164 L49 -166Z', '#c97753', null);
    grain(ctx, 'M46 -178 Q45 -173 48 -170 M55 -164 Q57 -167 61 -166', '#7b4a3b', 1.2);
    carved(ctx, 'M51 -161 Q46 -166 40 -163 Q34 -159 28 -161 Q32 -152 41 -156 Q48 -153 53 -157 Q56 -155 58 -157 L55 -160Z', '#493a31', ink, 1.25);
    carved(ctx, 'M40 -152 Q46 -155 51 -152 Q52 -147 48 -145 Q43 -143 40 -146Z', ink, null);
    carved(ctx, 'M42 -151 Q46 -153 50 -151 L49 -149 L43 -149Z', cream, null);
    grain(ctx, 'M22 -161 L26 -159 M22 -157 L26 -155 M26 -151 L29 -150', '#a4694e', 1);
    carved(ctx, 'M17 -167 Q21 -171 27 -168 Q30 -165 26 -163 Q22 -161 17 -164Z', '#cc805c', null);
    grain(ctx, 'M18 -165 L21 -168 M21 -164 L24 -167 M25 -164 L27 -166 M36 -156 L40 -158 M43 -157 L46 -159', '#985c46', .9);
    carved(ctx, 'M-17 -194 Q-9 -198 -4 -201 L-5 -213 Q-5 -219 1 -218 L8 -214 Q22 -220 28 -216 L37 -202 Q53 -203 62 -198 Q65 -195 60 -193 Q40 -190 25 -187 Q5 -185 -12 -188 Q-20 -189 -17 -194Z', '#dca34e', ink, 2.4);
    carved(ctx, 'M-4 -205 Q10 -202 33 -209 L37 -201 Q19 -195 -4 -198Z', '#99503a', ink, 1.5);
    carved(ctx, 'M-14 -192 Q8 -189 29 -196 Q49 -201 60 -197 Q29 -190 14 -187 Q-4 -186 -14 -189Z', '#9c673e', null);
    grain(ctx, 'M0 -211 L4 -207 M6 -212 L11 -207 M13 -213 L18 -209 M20 -214 L24 -210 M-12 -193 L-4 -193 M44 -197 L53 -197', '#875c3c', 1.2);
    carved(ctx, 'M-3 -200 Q14 -199 30 -204 Q21 -199 0 -197Z M-12 -190 Q-4 -190 5 -191 Q-2 -188 -11 -189Z', '#efc579', null);
  }

  function plaidShirt(ctx) {
    carved(ctx, 'M-16 -149 Q-5 -158 7 -154 L14 -149 L25 -151 Q38 -149 42 -136 Q40 -119 28 -106 L23 -88 Q-3 -82 -25 -96 L-34 -124Z', '#b6543b', ink, 2.4);
    grain(ctx, 'M-24 -138 L23 -112 M-25 -127 L22 -102 M-13 -149 L35 -123 M-21 -108 L0 -149 M-10 -102 L10 -142 M2 -100 L24 -142', '#653f36', 2.15);
    grain(ctx, 'M-22 -135 L24 -110 M-14 -108 L6 -147', '#e4a463', 1.15);
    carved(ctx, 'M-26 -138 L-16 -145 L-1 -115 L17 -113 L23 -142 L29 -141 L24 -105 Q32 -92 25 -75 Q19 -64 8 -63 L-4 -68 L-16 -64 L-27 -71 Q-36 -79 -28 -100 L-20 -111Z', '#354e58', ink, 2.3);
    carved(ctx, 'M-22 -108 Q-17 -103 -13 -100 L-19 -86 Q-24 -91 -25 -97Z M16 -108 L20 -108 L17 -88 L9 -84 L3 -89 L5 -101Z', '#55717a', null);
    grain(ctx, 'M4 -100 L17 -99 L15 -91 L8 -87 L4 -91Z M-26 -75 Q-19 -70 -12 -72 M-20 -109 L-17 -100', '#b9ae85', 1);
    oval(ctx, -.5, -111, 2.2, 2.2, maize);
    oval(ctx, 20, -111, 2.2, 2.2, maize);
    carved(ctx, 'M2 -153 L12 -157 L20 -151 L27 -151 L21 -138 L12 -144 L6 -140Z', '#dd8052', ink, 1.55);
  }

  function wavingTowel(ctx) {
    carved(ctx, 'M-40 -131 Q-48 -137 -52 -148 Q-61 -146 -67 -152 Q-63 -145 -66 -138 Q-69 -128 -58 -121 Q-50 -118 -45 -121 L-38 -124Z', '#ead8a7', ink, 1.8);
    grain(ctx, 'M-62 -146 Q-58 -140 -60 -134 Q-61 -126 -52 -123 M-59 -146 Q-54 -141 -56 -134 Q-57 -128 -49 -125', '#b9573a', 1.45);
    grain(ctx, 'M-51 -143 Q-54 -134 -46 -129', '#b3a584', 1.2);
  }

  function towelHand(ctx) {
    carved(ctx, 'M-19 -144 Q-28 -145 -32 -135 L-40 -126 L-46 -130 Q-51 -133 -53 -128 L-50 -122 Q-49 -119 -45 -119 L-35 -114 Q-31 -112 -27 -118 L-16 -131Z', '#bd7e59', ink, 2);
    carved(ctx, 'M-20 -147 Q-30 -147 -35 -138 L-39 -133 L-29 -125 Q-17 -129 -13 -139Z', '#b85d41', ink, 1.9);
    grain(ctx, 'M-32 -138 L-22 -132 M-34 -133 L-26 -128 M-27 -143 L-34 -134', '#6c4438', 1.4);
  }

  function reachingHand(ctx, reach) {
    ctx.save();
    ctx.translate(29, -136);
    ctx.rotate(reach);
    carved(ctx, 'M-6 2 Q-7 -7 0 -10 Q8 -11 17 -2 L30 5 L47 -4 L52 -9 Q56 -12 58 -10 Q59 -9 55 -5 L65 -8 Q69 -8 67 -5 L61 -2 L67 -3 Q70 -2 66 1 L56 6 Q50 7 44 6 L33 16 Q28 19 23 15 L3 9Z', '#e6a575', ink, 2);
    carved(ctx, 'M-8 -2 Q-8 -11 1 -13 Q12 -12 22 -4 L20 3 L16 7 L11 8 L-5 4Z', '#bc6244', ink, 2);
    grain(ctx, 'M-5 -8 L15 2 M1 -11 L18 -2 M6 -11 L0 2 M15 -8 L9 5', '#714434', 1.4);
    carved(ctx, 'M16 -7 L23 -3 L20 7 L15 10 L9 6Z', '#e9b978', ink, 1.55);
    grain(ctx, 'M52 0 L60 -3 M53 3 L62 0 M25 10 Q28 13 32 11', '#a66d50', 1.2);
    ctx.restore();
  }

  function farmer(ctx, x, footY, scale, pose = 'run', phase = 0) {
    ctx.save();
    ctx.translate(x, footY); ctx.scale(scale, scale);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const search = pose === 'search', lunging = pose === 'lunge';
    const stride = Math.sin(phase) * (search ? 10 : 36);
    runningBoot(ctx, -13, -stride, Math.max(0, stride) * .76, true);
    runningBoot(ctx, 7, stride, Math.max(0, -stride) * .76, false);
    ctx.translate(0, Math.cos(2 * phase) * 1.8);
    if (lunging) ctx.transform(1, 0, -.09, .92, -5, -6);
    ctx.save();
    ctx.translate(-21, -139);
    ctx.rotate(Math.cos(phase) * .15);
    ctx.translate(21, 139);
    wavingTowel(ctx);
    towelHand(ctx);
    ctx.restore();
    plaidShirt(ctx);
    farmersFace(ctx);
    reachingHand(ctx, search ? -.91 : lunging ? -.23 : Math.cos(phase) * .2 - .07);
    ctx.restore();
  }

  return { turkey, farmer };
})();
