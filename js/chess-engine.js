'use strict';
/* Schach-Engine: 0x88-Brett, legale Züge, Alpha-Beta mit Ruhesuche.
   Läuft im Hauptfenster (Regeln) und als Web Worker (Rechnen). */
const Chess = (() => {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BLACK = 8;
  const VAL = [0, 100, 320, 330, 500, 900, 20000];
  const N_OFF = [-33, -31, -18, -14, 14, 18, 31, 33];
  const K_OFF = [-17, -16, -15, -1, 1, 15, 16, 17];
  const B_DIR = [-17, -15, 15, 17], R_DIR = [-16, -1, 1, 16];
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CMASK = new Uint8Array(128).fill(15);
  CMASK[116] = 12; CMASK[119] = 14; CMASK[112] = 13; CMASK[4] = 3; CMASK[7] = 11; CMASK[0] = 7;

  /* Feldwerte aus Sicht von Weiß, a8 zuerst */
  const PST = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  ];
  const KING_MID = [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20];
  const KING_END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];

  const sqOf = s => (8 - +s[1]) * 16 + (s.charCodeAt(0) - 97);
  const nameOf = sq => 'abcdefgh'[sq & 7] + (8 - (sq >> 4));

  function load(g, fen) {
    const [pos, turn, cas, ep, half, full] = fen.trim().split(/\s+/);
    g.b.fill(0); let sq = 0;
    for (const ch of pos) {
      if (ch === '/') sq = ((sq >> 4) + 1) << 4;
      else if (ch >= '1' && ch <= '8') sq += +ch;
      else { const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1, p = t | (ch === ch.toLowerCase() ? BLACK : 0); g.b[sq] = p; if (t === K) g.kings[p >> 3] = sq; sq++; }
    }
    g.turn = turn === 'b' ? 1 : 0;
    g.castle = ((cas || '').includes('K') ? 1 : 0) | ((cas || '').includes('Q') ? 2 : 0) | ((cas || '').includes('k') ? 4 : 0) | ((cas || '').includes('q') ? 8 : 0);
    g.ep = ep && ep !== '-' ? sqOf(ep) : -1;
    g.half = +half || 0; g.full = +full || 1; g.hist = [];
    return g;
  }
  function create(fen) { return load({ b: new Array(128).fill(0), turn: 0, castle: 0, ep: -1, half: 0, full: 1, kings: [0, 0], hist: [] }, fen || START); }
  function fen(g) {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) { const p = g.b[r * 16 + f]; if (!p) { empty++; continue; } if (empty) { s += empty; empty = 0; } const ch = 'pnbrqk'[(p & 7) - 1]; s += p >> 3 ? ch : ch.toUpperCase(); }
      if (empty) s += empty; if (r < 7) s += '/';
    }
    const c = (g.castle & 1 ? 'K' : '') + (g.castle & 2 ? 'Q' : '') + (g.castle & 4 ? 'k' : '') + (g.castle & 8 ? 'q' : '');
    return `${s} ${g.turn ? 'b' : 'w'} ${c || '-'} ${g.ep >= 0 ? nameOf(g.ep) : '-'} ${g.half} ${g.full}`;
  }
  const posKey = g => fen(g).split(' ').slice(0, 4).join(' ');

  function attacked(g, sq, by) {
    const b = g.b, c = by << 3;
    if (by === 0) { if (!((sq + 15) & 0x88) && b[sq + 15] === P) return true; if (!((sq + 17) & 0x88) && b[sq + 17] === P) return true; }
    else { if (!((sq - 15) & 0x88) && b[sq - 15] === (P | BLACK)) return true; if (!((sq - 17) & 0x88) && b[sq - 17] === (P | BLACK)) return true; }
    for (let i = 0; i < 8; i++) { const t = sq + N_OFF[i]; if (!(t & 0x88) && b[t] === (N | c)) return true; }
    for (let i = 0; i < 8; i++) { const t = sq + K_OFF[i]; if (!(t & 0x88) && b[t] === (K | c)) return true; }
    for (let i = 0; i < 4; i++) { const d = B_DIR[i]; let t = sq + d; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (B | c) || p === (Q | c)) return true; break; } t += d; } }
    for (let i = 0; i < 4; i++) { const d = R_DIR[i]; let t = sq + d; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (R | c) || p === (Q | c)) return true; break; } t += d; } }
    return false;
  }

  function gen(g, capsOnly) {
    const b = g.b, us = g.turn, c = us << 3, them = us ^ 1, moves = [];
    const add = (from, to, flag, promo) => moves.push({ from, to, p: b[from], cap: flag === 2 ? (P | (them << 3)) : b[to], flag: flag || 0, promo: promo || 0 });
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq]; if (!p || (p >> 3) !== us) continue;
      const t = p & 7;
      if (t === P) {
        const dir = us ? 16 : -16, startR = us ? 1 : 6, promoR = us ? 7 : 0, one = sq + dir;
        if (!(one & 0x88) && !b[one]) {
          if ((one >> 4) === promoR) { add(sq, one, 0, Q); if (!capsOnly) { add(sq, one, 0, N); add(sq, one, 0, R); add(sq, one, 0, B); } }
          else if (!capsOnly) { add(sq, one, 0); if ((sq >> 4) === startR && !b[one + dir]) add(sq, one + dir, 1); }
        }
        for (let dx = -1; dx <= 1; dx += 2) {
          const to = one + dx; if (to & 0x88) continue;
          if (b[to]) { if ((b[to] >> 3) !== us) { if ((to >> 4) === promoR) { add(sq, to, 0, Q); add(sq, to, 0, N); add(sq, to, 0, R); add(sq, to, 0, B); } else add(sq, to, 0); } }
          else if (to === g.ep) add(sq, to, 2);
        }
      } else if (t === N || t === K) {
        const offs = t === N ? N_OFF : K_OFF;
        for (let i = 0; i < 8; i++) { const to = sq + offs[i]; if (to & 0x88) continue; const q = b[to]; if (!q) { if (!capsOnly) add(sq, to, 0); } else if ((q >> 3) !== us) add(sq, to, 0); }
        if (t === K && !capsOnly) {
          const home = us ? 4 : 116;
          if (sq === home) {
            const ks = us ? 4 : 1, qs = us ? 8 : 2;
            if ((g.castle & ks) && !b[home + 1] && !b[home + 2] && b[home + 3] === (R | c) && !attacked(g, home, them) && !attacked(g, home + 1, them) && !attacked(g, home + 2, them)) add(sq, home + 2, 3);
            if ((g.castle & qs) && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (R | c) && !attacked(g, home, them) && !attacked(g, home - 1, them) && !attacked(g, home - 2, them)) add(sq, home - 2, 4);
          }
        }
      } else {
        const dirs = t === B ? B_DIR : t === R ? R_DIR : K_OFF;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i]; let to = sq + d;
          while (!(to & 0x88)) { const q = b[to]; if (!q) { if (!capsOnly) add(sq, to, 0); } else { if ((q >> 3) !== us) add(sq, to, 0); break; } to += d; }
        }
      }
    }
    return moves;
  }

  function make(g, m) {
    const b = g.b, us = g.turn, c = us << 3;
    g.hist.push({ castle: g.castle, ep: g.ep, half: g.half });
    b[m.to] = m.promo ? (m.promo | c) : m.p; b[m.from] = 0;
    if (m.flag === 2) b[m.to + (us ? -16 : 16)] = 0;
    else if (m.flag === 3) { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = 0; }
    else if (m.flag === 4) { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = 0; }
    if ((m.p & 7) === K) g.kings[us] = m.to;
    g.castle &= CMASK[m.from] & CMASK[m.to];
    g.ep = m.flag === 1 ? (m.from + m.to) >> 1 : -1;
    g.half = ((m.p & 7) === P || m.cap) ? 0 : g.half + 1;
    if (us) g.full++;
    g.turn = us ^ 1;
  }
  function unmake(g, m) {
    const b = g.b, hh = g.hist.pop(); g.turn ^= 1; const us = g.turn;
    g.castle = hh.castle; g.ep = hh.ep; g.half = hh.half; if (us) g.full--;
    b[m.from] = m.p;
    if (m.flag === 2) { b[m.to] = 0; b[m.to + (us ? -16 : 16)] = m.cap; }
    else {
      b[m.to] = m.cap;
      if (m.flag === 3) { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = 0; }
      else if (m.flag === 4) { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = 0; }
    }
    if ((m.p & 7) === K) g.kings[us] = m.from;
  }
  const inCheck = (g, color) => attacked(g, g.kings[color], color ^ 1);
  function legal(g) {
    const us = g.turn, out = [];
    for (const m of gen(g, false)) { make(g, m); if (!attacked(g, g.kings[us], us ^ 1)) out.push(m); unmake(g, m); }
    return out;
  }
  function perft(g, d) { if (!d) return 1; let n = 0; const us = g.turn; for (const m of gen(g, false)) { make(g, m); if (!attacked(g, g.kings[us], us ^ 1)) n += perft(g, d - 1); unmake(g, m); } return n; }

  function evaluate(g) {
    const b = g.b; let score = 0, npm = 0, wk = 0, bk = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq]; if (!p) continue;
      const t = p & 7, r = sq >> 4, f = sq & 7;
      if (p >> 3) { if (t === K) { bk = (7 - r) * 8 + f; continue; } score -= VAL[t] + PST[t][(7 - r) * 8 + f]; }
      else { if (t === K) { wk = r * 8 + f; continue; } score += VAL[t] + PST[t][r * 8 + f]; }
      if (t !== P) npm += VAL[t];
    }
    const KT = npm <= 2700 ? KING_END : KING_MID;
    score += KT[wk] - KT[bk];
    return g.turn ? -score : score;
  }
  function insufficient(g) {
    let minor = 0;
    for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const t = g.b[sq] & 7; if (!t || t === K) continue; if (t === N || t === B) minor++; else return false; }
    return minor <= 1;
  }

  function search(g, o) {
    const t0 = Date.now(), limit = o.time || 4000; let nodes = 0, stop = false;
    const order = (ms, first) => {
      for (const m of ms) m.s = (m.cap ? 10 * VAL[m.cap & 7] - VAL[m.p & 7] + 10000 : 0) + (m.promo ? 9000 : 0) + (first && m.from === first.from && m.to === first.to && m.promo === first.promo ? 1e6 : 0);
      return ms.sort((a, b) => b.s - a.s);
    };
    function quies(alpha, beta, qd) {
      nodes++;
      const stand = evaluate(g); if (stand >= beta) return beta; if (stand > alpha) alpha = stand; if (qd <= 0) return alpha;
      const us = g.turn;
      for (const m of order(gen(g, true))) {
        make(g, m); if (attacked(g, g.kings[us], us ^ 1)) { unmake(g, m); continue; }
        const sc = -quies(-beta, -alpha, qd - 1); unmake(g, m);
        if (sc >= beta) return beta; if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function nega(depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() - t0 > limit) stop = true;
      if (stop) return 0;
      if (depth <= 0) return quies(alpha, beta, o.qd == null ? 6 : o.qd);
      if (g.half >= 100) return 0;
      const us = g.turn; let n = 0;
      for (const m of order(gen(g, false))) {
        make(g, m); if (attacked(g, g.kings[us], us ^ 1)) { unmake(g, m); continue; }
        n++; const sc = -nega(depth - 1, -beta, -alpha, ply + 1); unmake(g, m);
        if (stop) return 0; if (sc >= beta) return beta; if (sc > alpha) alpha = sc;
      }
      if (!n) return attacked(g, g.kings[us], us ^ 1) ? -100000 + ply : 0;
      return alpha;
    }
    const root = legal(g); if (!root.length) return null;
    let best = root[0], bestScore = 0;
    for (let d = 1; d <= o.depth; d++) {
      let alpha = -1e9, cur = null; order(root, best);
      for (const m of root) {
        /* Mit Rauschen (leichtere Stufen) braucht jeder Zug einen exakten Wert, also volles Fenster. */
        make(g, m); let sc = -nega(d - 1, -1e9, o.noise ? 1e9 : -alpha, 1);
        const exact = o.noise || sc > alpha;
        if (exact && o.seen && o.seen[posKey(g)] && sc > -50 && sc < 90000) sc = sc > 0 ? sc * 0.4 - 30 : sc - 30;
        unmake(g, m); if (stop) break;
        if (o.noise && Math.abs(sc) < 90000) sc += (Math.random() - 0.5) * o.noise;
        if (sc > alpha) { alpha = sc; cur = m; }
      }
      if (stop && d > 1) break;
      if (cur) { best = cur; bestScore = alpha; }
      if (stop || alpha > 90000) break;
    }
    return { move: best, score: bestScore, nodes };
  }

  const LEVELS = [null, { depth: 1, noise: 140, blunder: 0.3, qd: 0 }, { depth: 2, noise: 40, qd: 2 }, { depth: 3, noise: 8 }, { depth: 7, time: 2500 }];
  function think(g, level, seen) {
    const L = LEVELS[level] || LEVELS[2];
    if (L.blunder && Math.random() < L.blunder) { const ms = legal(g); return ms.length ? ms[(Math.random() * ms.length) | 0] : null; }
    const r = search(g, { depth: L.depth, time: L.time, noise: L.noise, qd: L.qd, seen });
    return r && r.move;
  }

  const LET = ['', '', 'S', 'L', 'T', 'D', 'K'];
  function san(g, m, legalMoves) {
    let s;
    if (m.flag === 3) s = 'O-O'; else if (m.flag === 4) s = 'O-O-O';
    else {
      const t = m.p & 7; s = LET[t];
      if (t === P) { if (m.cap) s = 'abcdefgh'[m.from & 7]; }
      else if (t !== K) {
        const others = legalMoves.filter(o => o.to === m.to && o.p === m.p && o.from !== m.from);
        if (others.length) { if (!others.some(o => (o.from & 7) === (m.from & 7))) s += 'abcdefgh'[m.from & 7]; else if (!others.some(o => (o.from >> 4) === (m.from >> 4))) s += 8 - (m.from >> 4); else s += nameOf(m.from); }
      }
      if (m.cap) s += 'x'; s += nameOf(m.to); if (m.promo) s += '=' + LET[m.promo];
    }
    make(g, m); const reply = legal(g).length, chk = inCheck(g, g.turn); unmake(g, m);
    return s + (chk ? (reply ? '+' : '#') : '');
  }

  const api = { create, load, fen, posKey, legal, make, unmake, inCheck, attacked, insufficient, think, search, san, perft, nameOf, sqOf, evaluate, START };
  if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof module === 'undefined') {
    self.onmessage = e => {
      const { id, fen: f, level, seen } = e.data, g = create(f), m = think(g, level, seen);
      self.postMessage({ id, move: m ? { from: m.from, to: m.to, promo: m.promo } : null });
    };
  }
  return api;
})();
if (typeof module !== 'undefined') module.exports = Chess;
