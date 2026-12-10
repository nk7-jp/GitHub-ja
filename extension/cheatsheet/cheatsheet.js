// Git の動き早見表：コミットの図を、場面（frame）ごとの配置として書き、そのあいだを動かして見せる
'use strict';

// ---- 図の部品 ----
// c: コミット（丸）, r: ブランチの札, e: 親子の線, z: 場所の枠（ステージなど）, f: コミットしていない変更
const C = (x, y, label, cls = 'main', from) => ({ t: 'c', x, y, label, cls, from });
const R = (x, y, label, cls = 'main') => ({ t: 'r', x, y, label, cls });
const E = (a, b, cls = 'main') => ({ t: 'e', a, b, cls });
const Z = (x, y, w, h, label) => ({ t: 'z', x, y, w, h, label });
const F = (x, y, label, cls = '', from) => ({ t: 'f', x, y, label, cls, from });
const fade = (el, o = 0) => ({ ...el, o });
const ghost = (el) => ({ ...el, cls: 'ghost', o: 0.6 });

const M = 115, B = 55;          // main の段 / 別ブランチの段
const X = [40, 95, 150, 205, 260, 312];

// 枝分かれした 2 本（merge・rebase の最初の形）
const forked = {
	A: C(X[0], M, 'A'), B: C(X[1], M, 'B'), C: C(X[2], M, 'C'),
	D: C(X[2], B, 'D', 'feat'), E: C(X[3], B, 'E', 'feat'),
	AB: E('A', 'B'), BC: E('B', 'C'), BD: E('B', 'D', 'feat'), DE: E('D', 'E', 'feat'),
	main: R(X[2], M + 27, 'main'), feature: R(X[3], B - 27, 'feature', 'feat'),
};

// reset の 3 種類で共通の形
const resetBase = {
	zS: Z(14, 92, 150, 70, 'ステージ（add 済み）'), zW: Z(176, 92, 150, 70, '作業ツリー（未 add）'),
	A: C(70, 50, 'A'), B: C(150, 50, 'B'), C: C(230, 50, 'C'),
	AB: E('A', 'B'), BC: E('B', 'C'),
	main: R(230, 20, 'main（HEAD）'),
};
const resetAfter = (chipX, cls = '') => ({
	...resetBase, C: ghost(resetBase.C), BC: ghost(resetBase.BC), main: R(150, 20, 'main（HEAD）'),
	ch: F(chipX, 132, 'C の変更', cls, 'C'),
});

// fetch・pull で共通の形
const remoteBase = {
	zR: Z(8, 6, 324, 76, 'リモート（GitHub）'), zL: Z(8, 96, 324, 98, '自分の PC'),
	rA: C(40, 50, 'A'), rB: C(95, 50, 'B'), rC: C(150, 50, 'C'), rD: C(205, 50, 'D'),
	rAB: E('rA', 'rB'), rBC: E('rB', 'rC'), rCD: E('rC', 'rD'),
	rmain: R(262, 50, 'main'),
	A: C(40, 145, 'A'), B: C(95, 145, 'B'), AB: E('A', 'B'),
	main: R(95, 175, 'main'), omain: R(95, 117, 'origin/main', 'remote'),
};
const fetched = {
	...remoteBase,
	C: C(150, 145, 'C', 'new', 'rC'), D: C(205, 145, 'D', 'new', 'rD'),
	BC: E('B', 'C', 'new'), CD: E('C', 'D', 'new'),
	omain: R(205, 117, 'origin/main', 'remote'),
};

const GROUPS = [
	{
		title: 'ブランチを取り込む',
		items: [
			{
				cmd: 'git merge', what: '2 本の流れを合流させる。合流点にマージコミットができる',
				tip: '履歴がそのまま残る。取り込みのいちばん基本の方法',
				frames: [
					{ note: 'main と feature が B から分かれている', el: forked },
					{ run: 'git merge feature', note: 'C と E をまとめたコミット M ができ、main が進む', el: {
						...forked, M: C(X[4], M, 'M', 'new'), CM: E('C', 'M'), EM: E('E', 'M', 'feat'), main: R(X[4], M + 27, 'main'),
					} },
				],
			},
			{
				cmd: 'git rebase', what: 'ブランチの根元を付け替える。コミットは作り直される',
				tip: 'push 済みで他の人も使うブランチではやらない', warn: true,
				frames: [
					{ note: 'feature で作業中に main が進んだ', el: forked },
					{ run: 'git rebase main', note: 'D・E を C の後ろに作り直す（D′・E′）', el: {
						...forked, D: ghost(forked.D), E: ghost(forked.E), BD: ghost(forked.BD), DE: ghost(forked.DE),
						D2: C(X[3], M, 'D′', 'new', 'D'), E2: C(X[4], M, 'E′', 'new', 'E'),
						CD2: E('C', 'D2', 'new'), D2E2: E('D2', 'E2', 'new'), feature: R(X[4], M - 27, 'feature', 'feat'),
					} },
					{ run: 'git rebase main', note: '元の D・E は使われなくなり、履歴が一直線になる', el: {
						...forked, D: undefined, E: undefined, BD: undefined, DE: undefined,
						D2: C(X[3], M, 'D′', 'new'), E2: C(X[4], M, 'E′', 'new'),
						CD2: E('C', 'D2', 'new'), D2E2: E('D2', 'E2', 'new'), feature: R(X[4], M - 27, 'feature', 'feat'),
					} },
				],
			},
			{
				cmd: 'git cherry-pick', what: '選んだコミット 1 つだけを、いまのブランチにコピーする',
				tip: '別ブランチの修正を 1 つだけ先に入れたいときに',
				frames: (() => {
					const base = {
						...forked, F: C(X[4], B, 'F', 'feat'), EF: E('E', 'F', 'feat'), feature: R(X[4], B - 27, 'feature', 'feat'),
					};
					return [
						{ note: 'feature の E だけを main に入れたい', el: base },
						{ run: 'git cherry-pick E', note: 'E と同じ変更の E′ が main にできる。E 自体はそのまま', el: {
							...base, E2: C(X[3], M, 'E′', 'new', 'E'), CE2: E('C', 'E2', 'new'), main: R(X[3], M + 27, 'main'),
						} },
					];
				})(),
			},
			{
				cmd: 'squash', what: 'いくつものコミットを 1 つにまとめる',
				tip: 'GitHub の「Squash and merge」もこの形。git merge --squash でもできる',
				frames: (() => {
					const base = {
						A: C(X[0], M, 'A'), B: C(X[1], M, 'B', 'feat'), C: C(X[2], M, 'C', 'feat'), D: C(X[3], M, 'D', 'feat'),
						AB: E('A', 'B', 'feat'), BC: E('B', 'C', 'feat'), CD: E('C', 'D', 'feat'),
						main: R(X[0], M + 27, 'main'), feature: R(X[3], M - 27, 'feature', 'feat'),
					};
					const gather = { x: X[2], y: M };
					return [
						{ note: '細かいコミット B・C・D がある', el: base },
						{ run: 'git rebase -i（squash を選ぶ）', note: 'B・C・D を寄せ集めて…', el: {
							...base, B: { ...base.B, ...gather }, C: { ...base.C, ...gather }, D: { ...base.D, ...gather },
							feature: R(X[2], M - 27, 'feature', 'feat'),
						} },
						{ run: 'git rebase -i（squash を選ぶ）', note: '中身は同じ 1 つのコミット S になる', el: {
							A: base.A, main: base.main, S: C(X[2], M, 'S', 'new'), AS: E('A', 'S', 'new'), feature: R(X[2], M - 27, 'feature', 'feat'),
						} },
					];
				})(),
			},
		],
	},
	{
		title: 'コミットを取り消す',
		items: [
			{
				cmd: 'git reset --soft', what: 'コミットだけ取り消す。変更はステージに残る',
				tip: '直前のコミットをやり直したい・まとめ直したいときに',
				frames: [
					{ note: 'C をコミットした直後', el: resetBase },
					{ run: 'git reset --soft HEAD~1', note: 'main が B に戻り、C の変更は add 済みのまま', el: resetAfter(89) },
				],
			},
			{
				cmd: 'git reset --mixed', what: 'コミットと add を取り消す。変更は作業ツリーに残る',
				tip: 'オプションなしの git reset と同じ。add し直したいときに',
				frames: [
					{ note: 'C をコミットした直後', el: resetBase },
					{ run: 'git reset HEAD~1', note: 'main が B に戻り、C の変更は未 add の状態で残る', el: resetAfter(251) },
				],
			},
			{
				cmd: 'git reset --hard', what: 'コミットも変更も捨てて、まるごと前の状態に戻す',
				tip: 'コミットしていない変更は元に戻せない', warn: true,
				frames: [
					{ note: 'C をコミットした直後', el: resetBase },
					{ run: 'git reset --hard HEAD~1', note: 'main が B に戻り、C の変更は…', el: {
						...resetAfter(170, 'danger'), ch: F(190, 76, 'C の変更', 'danger', 'C'),
					} },
					{ run: 'git reset --hard HEAD~1', note: 'ステージにも作業ツリーにも残らず消える', el: {
						...resetAfter(170, 'danger'), ch: fade(F(170, 132, 'C の変更', 'danger')), C: fade(ghost(resetBase.C), 0.25), BC: fade(ghost(resetBase.BC), 0.25),
					} },
				],
			},
			{
				cmd: 'git revert', what: '打ち消すコミットを新しく足す。履歴は消さない',
				tip: 'push 済みのコミットを取り消すならこちらが安全',
				frames: (() => {
					const base = {
						A: C(X[0], M, 'A'), B: C(X[1], M, 'B'), C: C(X[2], M, 'C', 'danger'),
						AB: E('A', 'B'), BC: E('B', 'C'), main: R(X[2], M + 27, 'main'),
					};
					return [
						{ note: 'C に不具合があった', el: base },
						{ run: 'git revert C', note: 'C の逆の変更 C⁻ を足す。C も C⁻ も履歴に残る', el: {
							...base, R: C(X[3], M, 'C⁻', 'new'), CR: E('C', 'R'), main: R(X[3], M + 27, 'main'),
						} },
					];
				})(),
			},
		],
	},
	{
		title: 'リモートとやりとりする',
		items: [
			{
				cmd: 'git fetch', what: 'リモートの新しいコミットを取ってくるだけ',
				tip: '自分の main も作業ファイルも変わらないので、様子見に安全',
				frames: [
					{ note: 'GitHub には C・D が増えている', el: remoteBase },
					{ run: 'git fetch', note: 'C・D が届き origin/main だけが進む。main はそのまま', el: fetched },
				],
			},
			{
				cmd: 'git pull', what: 'fetch してから、自分のブランチに取り込む',
				tip: '設定によっては merge ではなく rebase で取り込む',
				frames: [
					{ note: 'GitHub には C・D が増えている', el: remoteBase },
					{ run: 'git pull（1. fetch）', note: 'まず C・D を取ってきて…', el: fetched },
					{ run: 'git pull（2. merge）', note: '自分の main も D まで進める', el: { ...fetched, main: R(205, 175, 'main') } },
				],
			},
		],
	},
	{
		title: '作業を切り替える',
		items: [
			{
				cmd: 'git stash', what: '作りかけの変更を一時的にしまっておく',
				tip: 'git stash list で一覧。pop で取り出すと stash からは消える',
				frames: (() => {
					const base = {
						zW: Z(14, 80, 150, 80, '作業ツリー'), zS: Z(176, 80, 150, 80, 'スタッシュ（一時置き場）'),
						A: C(70, 40, 'A'), B: C(140, 40, 'B'), AB: E('A', 'B'), main: R(208, 40, 'main（HEAD）'),
						ch: F(89, 126, '作りかけ'),
					};
					return [
						{ note: '作業の途中で、急に別の作業をしたくなった', el: base },
						{ run: 'git stash', note: '変更をしまうと、作業ツリーがきれいになる', el: { ...base, ch: F(251, 126, '作りかけ') } },
						{ run: 'git stash pop', note: '戻ってきたら取り出して続きから', el: base },
					];
				})(),
			},
			{
				cmd: 'git worktree', what: '同じリポジトリの別ブランチを、別フォルダで同時に開く',
				tip: 'レビューや急ぎの修正を、今の作業を止めずにできる',
				frames: (() => {
					const base = {
						A: C(40, 35, 'A'), B: C(95, 35, 'B'), C: C(150, 35, 'C'), D: C(150, 82, 'D', 'feat'),
						AB: E('A', 'B'), BC: E('B', 'C'), BD: E('B', 'D', 'feat'),
						main: R(202, 35, 'main'), feature: R(210, 82, 'feature', 'feat'),
						z1: Z(14, 110, 150, 72, 'my-app/'), w1: F(89, 152, 'main を編集中'),
					};
					return [
						{ note: 'ふつうは 1 つのフォルダで 1 つのブランチだけ', el: base },
						{ run: 'git worktree add ../my-app-feature feature', note: '別フォルダに feature が開き、切り替えなしで両方さわれる', el: {
							...base, z2: Z(176, 110, 150, 72, 'my-app-feature/'), w2: F(251, 152, 'feature を編集中', '', 'feature'),
						} },
					];
				})(),
			},
		],
	},
];

// ---- 描画 ----
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (name, attrs = {}) => {
	const n = document.createElementNS(NS, name);
	for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
	return n;
};
const textWidth = (s) => [...s].reduce((w, ch) => w + (ch.charCodeAt(0) < 0x2000 ? 6.4 : 11), 0);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TWEEN = reduceMotion ? 0 : 750;
const HOLD = 1900;

// すべての場面が収まる範囲だけを表示して、図をできるだけ大きく見せる
function fitBox(frames) {
	let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
	const add = (ax, ay, bx, by) => { x0 = Math.min(x0, ax); y0 = Math.min(y0, ay); x1 = Math.max(x1, bx); y1 = Math.max(y1, by); };
	for (const f of frames) {
		for (const d of Object.values(f.el)) {
			if (!d || d.t === 'e') continue;
			if (d.t === 'c') add(d.x - 13, d.y - 13, d.x + 13, d.y + 13);
			else if (d.t === 'z') add(d.x, d.y, d.x + d.w, d.y + d.h);
			else {
				const w = textWidth(d.label) / 2 + 8, h = d.t === 'r' ? 10 : 12;
				add(d.x - w, d.y - h, d.x + w, d.y + h);
			}
		}
	}
	const pad = 6;
	x0 = Math.min(x0, 20); x1 = Math.max(x1, 320);  // 横幅はそろえて、図の大きさが揃うようにする
	return `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`;
}

class Diagram {
	constructor(item, figure, stepBox) {
		this.item = item;
		this.stepBox = stepBox;
		this.svg = svgEl('svg', { viewBox: fitBox(item.frames), role: 'img', 'aria-label': `${item.cmd} の図` });
		this.layers = {};
		for (const k of ['z', 'e', 'c', 'f', 'r']) this.svg.appendChild(this.layers[k] = svgEl('g'));
		figure.appendChild(this.svg);
		this.nodes = new Map();  // id → { def, g, cur: {x,y,o}, from: {x,y,o}, to: {x,y,o} }
		this.frame = 0;
		this.playing = !reduceMotion;
		this.visible = false;
		this.show(0, true);
	}

	make(id, def) {
		const g = svgEl('g', { class: { c: 'commit', r: 'ref', e: 'edge', z: 'zone', f: 'chip' }[def.t] });
		if (def.t === 'c') {
			g.append(svgEl('circle', { r: 12 }), svgEl('text'));
		} else if (def.t === 'r' || def.t === 'f') {
			g.append(svgEl('rect', { rx: def.t === 'r' ? 9 : 4 }), svgEl('text'));
		} else if (def.t === 'z') {
			g.append(svgEl('rect', { rx: 8 }), svgEl('text'));
		} else if (def.t === 'e') {
			const line = svgEl('line');
			this.layers.e.appendChild(line);
			return line;
		}
		this.layers[def.t].appendChild(g);
		return g;
	}

	style(n) {
		const { def, g } = n;
		const cls = { c: 'commit', r: 'ref', e: 'edge', z: 'zone', f: 'chip' }[def.t];
		g.setAttribute('class', `${cls} ${def.cls || ''}`.trim());
		if (def.t === 'e') return;
		const text = g.querySelector('text');
		text.textContent = def.label;
		const rect = g.querySelector('rect');
		if (def.t === 'r' || def.t === 'f') {
			const w = textWidth(def.label) + 14, h = def.t === 'r' ? 18 : 22;
			Object.entries({ x: -w / 2, y: -h / 2, width: w, height: h }).forEach(([k, v]) => rect.setAttribute(k, v));
		} else if (def.t === 'z') {
			Object.entries({ x: 0, y: 0, width: def.w, height: def.h }).forEach(([k, v]) => rect.setAttribute(k, v));
			Object.entries({ x: def.w - 8, y: 15, 'text-anchor': 'end' }).forEach(([k, v]) => text.setAttribute(k, v));
		}
	}

	show(index, instant = false) {
		this.frame = index;
		const f = this.item.frames[index];
		const seen = new Set();
		for (const [id, def] of Object.entries(f.el)) {
			if (!def) continue;
			seen.add(id);
			const to = { x: def.x || 0, y: def.y || 0, o: def.o ?? 1 };
			let n = this.nodes.get(id);
			if (!n) {
				const src = def.from && this.nodes.get(def.from);
				const start = src ? { ...src.cur, o: 0 } : { ...to, o: 0 };
				n = { def, g: this.make(id, def), cur: start };
				this.nodes.set(id, n);
			}
			n.def = def;
			n.from = { ...n.cur };
			n.to = to;
			n.gone = false;
			this.style(n);
		}
		for (const [id, n] of this.nodes) {
			if (seen.has(id)) continue;
			n.from = { ...n.cur };
			n.to = { ...n.cur, o: 0 };
			n.gone = true;
		}
		this.stepBox.innerHTML = '';
		if (f.run) {
			const code = document.createElement('code');
			code.textContent = f.run;
			this.stepBox.appendChild(code);
		}
		const note = document.createElement('span');
		note.className = 'note';
		note.textContent = f.note;
		this.stepBox.appendChild(note);
		this.animate(instant ? 0 : TWEEN);
	}

	animate(dur) {
		cancelAnimationFrame(this.raf);
		const t0 = performance.now();
		const tick = (now) => {
			const p = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
			const k = ease(p);
			for (const n of this.nodes.values()) {
				for (const a of ['x', 'y', 'o']) n.cur[a] = n.from[a] + (n.to[a] - n.from[a]) * k;
			}
			this.paint();
			if (p < 1) this.raf = requestAnimationFrame(tick);
			else for (const [id, n] of this.nodes) if (n.gone) { n.g.remove(); this.nodes.delete(id); }
		};
		this.raf = requestAnimationFrame(tick);
	}

	paint() {
		for (const n of this.nodes.values()) {
			const { def, g, cur } = n;
			if (def.t === 'e') {
				const a = this.nodes.get(def.a), b = this.nodes.get(def.b);
				if (!a || !b) { g.setAttribute('opacity', 0); continue; }
				const dx = b.cur.x - a.cur.x, dy = b.cur.y - a.cur.y, len = Math.hypot(dx, dy);
				if (len < 25) { g.setAttribute('opacity', 0); continue; }
				const ux = dx / len * 12, uy = dy / len * 12;
				g.setAttribute('x1', a.cur.x + ux); g.setAttribute('y1', a.cur.y + uy);
				g.setAttribute('x2', b.cur.x - ux); g.setAttribute('y2', b.cur.y - uy);
				g.setAttribute('opacity', Math.min(cur.o, a.cur.o, b.cur.o));
			} else {
				g.setAttribute('transform', `translate(${cur.x} ${cur.y})`);
				g.setAttribute('opacity', cur.o);
			}
		}
	}

	next() {
		const last = this.item.frames.length - 1;
		this.show(this.frame >= last ? 0 : this.frame + 1);
	}

	loop() {
		clearTimeout(this.timer);
		if (!this.playing || !this.visible) return;
		const atEnd = this.frame === this.item.frames.length - 1;
		this.timer = setTimeout(() => { this.next(); this.loop(); }, HOLD + (atEnd ? 1200 : 0) + TWEEN);
	}

	restart() {
		this.show(0, true);
		this.loop();
	}
}

// ---- ページを組み立てる ----
const diagrams = [];
const grid = document.getElementById('cards');
let num = 0;
for (const group of GROUPS) {
	for (const item of group.items) {
		num++;
		const card = document.createElement('article');
		card.className = 'card';
		card.innerHTML = `
			<p class="kind"><span class="num"></span><span class="group"></span></p>
			<h3><code></code></h3>
			<p class="what"></p>
			<figure title="クリックで止める・動かす"><span class="paused-badge" hidden>停止中</span></figure>
			<div class="step" aria-live="polite"></div>
			<p class="tip"><span></span><button type="button">もう一度</button></p>`;
		card.querySelector('.num').textContent = String(num).padStart(2, '0');
		card.querySelector('.group').textContent = group.title;
		card.querySelector('h3 code').textContent = item.cmd;
		card.querySelector('.what').textContent = item.what;
		card.querySelector('.tip span').textContent = item.tip;
		if (item.warn) card.querySelector('.tip').classList.add('warn');
		const fig = card.querySelector('figure');
		const d = new Diagram(item, fig, card.querySelector('.step'));
		d.badge = card.querySelector('.paused-badge');
		d.card = card;
		diagrams.push(d);
		fig.addEventListener('click', () => {
			if (reduceMotion) { d.next(); return; }
			setPlaying(d, !d.playing);
		});
		card.querySelector('.tip button').addEventListener('click', () => {
			if (reduceMotion) { d.show(0, true); return; }
			setPlaying(d, true);
			d.restart();
		});
		grid.appendChild(card);
	}
}

function setPlaying(d, on) {
	d.playing = on;
	d.badge.hidden = on;
	if (on) d.loop(); else clearTimeout(d.timer);
	syncPauseAll();
}

// 動きを減らす設定なら自動では動かさず、図をクリックして 1 場面ずつ進める
if (reduceMotion) {
	for (const d of diagrams) d.card.querySelector('figure').title = 'クリックで次の場面へ';
}

// 画面に見えているものだけ動かす
const io = new IntersectionObserver((entries) => {
	for (const en of entries) {
		const d = diagrams.find((x) => x.card === en.target);
		d.visible = en.isIntersecting;
		if (d.visible) d.loop(); else clearTimeout(d.timer);
	}
}, { threshold: 0.3 });
for (const d of diagrams) io.observe(d.card);

const pauseAll = document.getElementById('pauseAll');
function syncPauseAll() {
	pauseAll.textContent = diagrams.some((d) => d.playing) ? 'すべて止める' : 'すべて動かす';
}
pauseAll.addEventListener('click', () => {
	const on = !diagrams.some((d) => d.playing);
	for (const d of diagrams) setPlaying(d, on);
});
if (reduceMotion) pauseAll.hidden = true;
syncPauseAll();
