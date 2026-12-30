// ==UserScript==
// @name         Tool Voice Char - @Tn Panh
// @author       Tn Panh
// @namespace    ggpt
// @version      2.69.0.1
// @description  Đọc thành tiếng lời thoại Trung, Nhật, Hàn, Anh, Nga, Pháp, Đức, Việt trong khung chat Google AI Studio. Chạm vào câu để nghe. Dùng giọng có sẵn trong máy, giọng Fish Audio, ElevenLabs, MiMo, Inworld, Cartesia, hoặc giọng Việt VieNeu
// @match        https://aistudio.google.com/*
// @match        https://fish.audio/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.listValues
// @grant        GM.xmlHttpRequest
// @updateURL    https://raw.githubusercontent.com/tnpanh/celestial-post-theme/main/tool-voice-char-iphone.user.js
// @downloadURL  https://raw.githubusercontent.com/tnpanh/celestial-post-theme/main/tool-voice-char-iphone.user.js
// @run-at       document-idle
// @noframes
// @inject-into  content
// ==/UserScript==
function start(GM_getValue, GM_setValue, GM_xmlhttpRequest) {
(() => {
  'use strict';
  const D = document, W = window, HOST_ID = 'ggdoc-root';
  if (D.getElementById(HOST_ID)) return;

  /* ---------- Lưu trữ: nằm trong kho riêng của script, trang web không đọc được ---------- */
  const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  const KEEP = { chats: x => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length, favs: x => Array.isArray(x) && x.length }, spare = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('ggdoc_keep_' + k) || 'null'); localStorage.setItem('ggdoc_keep_' + k, JSON.stringify(v)); } catch {} return null; };
  /* Đồng hồ tính theo giờ thật: máy khóa màn hình rồi mở lại vẫn biết đã quá giờ */
  const overdue = (ms, f) => { const at = Date.now() + ms, t = setInterval(() => { if (Date.now() < at) return; clearInterval(t); f(); }, Math.min(1000, ms)); return () => clearInterval(t); };
  /* Có app chạy tool bỏ qua giờ hẹn, hoặc bị máy tắt ngầm nên im luôn. Tool tự canh giờ, quá hẹn thì coi như hỏng để còn gửi lại. */
  let appBad = 0; const gmx = d => {
    if (!d.timeout) return GM_xmlhttpRequest(d);
    let over = false, h = null; const o = { ...d }, end = f => x => { if (over) return; over = true; off(); f?.(x); }, off = overdue(d.timeout + 2500, () => { if (over) return; over = true; appBad = Date.now() + 6e5; try { h?.abort?.(); } catch {} (d.ontimeout || d.onerror)?.({}); });
    for (const k of ['onload', 'onerror', 'ontimeout', 'onabort']) o[k] = end(d[k]);
    try { h = GM_xmlhttpRequest(o); } catch (e) { over = true; off(); throw e; } return { abort: () => { off(); try { h?.abort?.(); } catch {} } };
  };
  let deepKeep = null;                                           // bản dự phòng thứ hai, gắn khi kho âm thanh đã mở
  const load0 = (k, d) => { try { const v = hasGM ? GM_getValue(k) : localStorage.getItem('ggdoc_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const load = (k, d) => { const v = load0(k, d), ok = KEEP[k]; if (!ok || ok(v)) return v; const b = spare(k); if (b && b.v && ok(b.v)) { save(k, b.v); return b.v; } return v; };
  const save = (k, v) => { if (KEEP[k]) { spare(k, { v, t: Date.now() }); deepKeep?.(k, v); } try { const s = JSON.stringify(v); hasGM ? GM_setValue(k, s) : localStorage.setItem('ggdoc_' + k, s); } catch {} };

  const RX_VOICE = /fish\.audio\/(?:[a-z-]{2,6}\/)?m\/([0-9a-f]{32})/i, RX_KEY = /sk-fish-[\w-]{16,200}/;

  /* ---------- Phần chạy trên fish.audio: chỉ thêm một thanh nhỏ ở đáy trang ----------
     Trang giọng: nút lấy giọng. Trang khóa: chỉ tìm khóa khi người dùng vừa bấm "Nối Fish" trong AI Studio (30 phút). */
  if (location.hostname.endsWith('fish.audio')) {
    const el = (t, css, x) => { const e = D.createElement(t); e.style.cssText = css; if (x) e.textContent = x; return e; };
    const host = D.createElement('div'); host.id = HOST_ID; const sh = host.attachShadow({ mode: 'open' }); (D.body || D.documentElement).append(host);
    let shown = '', closed = '', opened = false;
    const bar = (id, text, label, act) => {
      if (shown === id || closed === id) return; shown = id; sh.replaceChildren(); if (!text) return;
      const b = el('div', 'all:initial;position:fixed;z-index:2147483000;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));margin:auto;max-width:460px;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:10px 8px 10px 14px;border-radius:20px;border:1px solid rgba(143,169,200,.34);background:linear-gradient(150deg,#262b32,#14181e);color:#d7e0ea;font:15px/1.4 system-ui,sans-serif;box-shadow:0 14px 34px -12px rgba(0,0,0,.6)');
      const t = el('span', 'flex:1;min-width:0;overflow-wrap:anywhere', text); t.setAttribute('role', 'status'); b.append(t);
      if (label) { const k = el('button', 'all:unset;box-sizing:border-box;cursor:pointer;min-height:42px;display:flex;align-items:center;padding:0 14px;border-radius:999px;background:#8fa9c8;color:#141e29;font:600 15px system-ui,sans-serif;white-space:nowrap', label); k.setAttribute('role', 'button'); k.tabIndex = 0; k.addEventListener('click', e => { if (e.isTrusted) act(t, k); }); b.append(k); }
      const x = el('button', 'all:unset;cursor:pointer;width:36px;height:42px;text-align:center;font:20px system-ui', '×'); x.setAttribute('aria-label', 'Đóng'); x.addEventListener('click', () => { closed = id; shown = ''; sh.replaceChildren(); }); b.append(x); sh.append(b);
    };
    const findKey = () => { for (const i of D.querySelectorAll('input,textarea')) { const m = (i.value || '').match(RX_KEY); if (m) return m[0]; } return ((D.body.innerText || '').match(RX_KEY) || [])[0] || ''; };
    setInterval(() => {
      if (D.hidden) return; const m = location.href.match(RX_VOICE) || location.href.match(/[?&]modelId=([0-9a-f]{32})/i), flow = Date.now() - load('flow', 0) < 18e5;
      if (flow) { const k = findKey(); if (k) return bar('k' + k, 'Đã thấy khóa vừa tạo.', 'Dùng khóa này', (t, b) => { save('newkey', { k, t: Date.now() }); save('flow', 0); t.textContent = 'Xong. Quay lại tab AI Studio là dùng được.'; b.remove(); closed = ''; }); }
      if (m) { const id = m[1].toLowerCase(); return bar('v' + id, 'Dùng giọng này để đọc thoại?', 'Lấy giọng', (t, b) => { const name = /modelId=/i.test(location.href) ? '' : (D.title.split(/\s+AI Voice|\s*\|/i)[0] || '').trim().slice(0, 60); const about = D.querySelector('meta[name="description"]')?.content || '', g = (`${about} ${(D.querySelector('main') || D.body).innerText.slice(0, 700)}`.match(/\b(Female|Male)\b/) || [])[1]; save('inbox', { id, name, g: g ? g === 'Male' ? 'm' : 'f' : '', t: Date.now() }); t.textContent = 'Đã lấy giọng. Quay lại tab AI Studio để dùng.'; b.remove(); }); }
      if (flow && !opened && /\/developers\//.test(location.pathname)) { const b = [...D.querySelectorAll('button,a')].find(x => /^\s*(?:log ?in|sign ?in|登录|登入|ログイン|로그인|đăng nhập)(?![\p{L}])/iu.test(x.textContent) && x.getClientRects().length); if (b) { opened = true; b.click(); } }
      if (flow) return bar('hint', 'Đăng nhập rồi bấm tạo API key. Khóa hiện ra thì nút lấy khóa sẽ nằm ở đây.');
      if (!shown.startsWith('k')) bar('', '');
    }, 900);
    return;
  }

  const FREE = 's3-pro-free', MODELS = { [FREE]: 'Miễn phí', 's3-pro': 'S3 Pro', 'drama-3': 'Drama 3' };
  const cfg = Object.assign({ auto: false, tale: false, taleTr: false, tts: true, call: true, tel: false, follow: true, pre: true, hide: true, feel: true, flow: true, pers: true, act: 3, viCue: 'vi', model: FREE, y: 0.27, side: 'right' }, load('cfg', {}));
  if (!cfg.tel22) { cfg.tel22 = true; cfg.tel = false; save('cfg', cfg); }   // lọc tiếng qua điện thoại làm giọng khác đi: tắt sẵn, ai thích thì bật lại
  if (cfg.paid) cfg.model = 's3-pro'; delete cfg.paid; if (!MODELS[cfg.model]) cfg.model = FREE;
  let key = load('key', '');
  let chats = load('chats', {});            // { idChat: { voices:[{names,lang,id,src}], t } }
  const saveCfg = () => save('cfg', cfg);
  const LANGS = { zh: 'Trung', ja: 'Nhật', ko: 'Hàn', en: 'Anh', ru: 'Nga', fr: 'Pháp', de: 'Đức', vi: 'Việt' };
  const TAG = { zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', en: 'en-US', ru: 'ru-RU', fr: 'fr-FR', de: 'de-DE', vi: 'vi-VN' };
  const SAMPLE = { zh: '你好，我一直在等你。', ja: 'こんにちは。ずっと待っていたよ。', ko: '안녕, 계속 기다리고 있었어.', en: 'Hey. I was waiting for you, you know.', ru: 'Привет. Я всё это время ждал тебя.', fr: 'Salut. Je t’attendais, tu sais.', de: 'Hey. Ich habe auf dich gewartet, weißt du.', vi: 'Em về rồi à? Anh đợi em nãy giờ.' };

  /* ---------- Nhận chữ ---------- */
  const HAN = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\u3005', KANA = '\\u3041-\\u3096\\u30a1-\\u30fa\\u30fc\\uff66-\\uff9d', HANGUL = '\\uac00-\\ud7af\\u3131-\\u318e', CYR = '\\u0400-\\u04ff';
  const rxAny = new RegExp(`[${HAN}${KANA}${HANGUL}${CYR}]`), rxAnyG = new RegExp(rxAny.source, 'g');
  const rxKana = new RegExp(`[${KANA}]`), rxHangul = new RegExp(`[${HANGUL}]`), rxCyr = new RegExp(`[${CYR}]`), rxCJK = new RegExp(`[${HAN}${KANA}${HANGUL}]`);
  // Chữ hay gặp trong tiếng Trung mà tiếng Nhật hầu như không dùng
  const rxZh = /[你您她它们們这這吗嗎呢吧啊呀哦嗯嘛啦没沒么麼说說还很谁哪爱为爲对对时时过过让讓给給开开门见觉觉现实问题欢头发东车马话语谢请认识听该从边样长风场电书张业动劳达连运进远选适图团园圆坏块处备复奖妈孙宁审尘层岛币师帮归录忆怀态总惊惯战戏户拥择换损摇敌显晓杀权杨极树桥梦检毕汉汤沟泪洁测济满灵烦烧热爷牵环疯皱盖盘种稳穷笔签简纪约红级纯纸线练细终经结绕绝统继绩维缘网罗羡职联聪肃胜脑脸艺节苏药获虑虽补袭观规视览计订讨训议记讲许论设访证评词试诗诚诞详误诸读课谈谊谋谎谜谓负财责败货质贪贫购贵费贺资赌赏赔赖赶趋跃踪轮软轻载较辆输迟递遗针钟钥钱铁铃银锁错键镜闪闭闷闹闻阳阴阵阶际陆陈险隐难页顺须顾顿预领频愿飘飞饭饮饿馆驾骂骄骗鱼鲜鸟鸡鸣齐龙们]/;
  const PUNCT = '\\s\\d\\u3000-\\u3004\\u3006-\\u303f\\uff01-\\uff20\\uff3b-\\uff40\\uff5b-\\uff65\\u2026\\u2014\\u30fb!?,.~、。';
  const RUN = new RegExp(`[${HAN}${KANA}${HANGUL}${CYR}][${HAN}${KANA}${HANGUL}${CYR}${PUNCT}:;«»„“”\\u2013-]*`, 'g');
  const rxViet = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
  const QUOTES = /“([^”\n]{1,900})”|「([^」\n]{1,900})」|『([^』\n]{1,900})』|"([^"\n]{1,900})"|«([^»\n]{1,900})»|„([^“”\n]{1,900})[“”]|»([^«»\n]{1,900})«|‘((?:[^’\n]|’(?=\p{L})){1,900})’/gu;
  const count = s => (s.match(rxAnyG) || []).length;
  const tidy = s => s.replace(/\s+/g, ' ').trim();

  // Bỏ phiên âm, bản dịch; chỉ giữ phần cần đọc
  function clean(raw) {
    let s = raw.replace(/[（(\[［【][^（()）\[\]［］【】]*[）)\]］】]/g, m => rxAny.test(m) && !/[a-zà-ỹ]/i.test(m) && !/^[\[［【]/.test(m) ? m : ' ');
    // furigana kiểu 漢字(かんじ)
    s = s.replace(new RegExp(`([${HAN}])[（(][${KANA}]+[）)]`, 'g'), '$1');
    if (rxViet.test(s) || /[a-z]{2,}(\s+[a-z']+){3,}/i.test(s)) s = (s.match(RUN) || []).join(' ').replace(/[\s:;«„“–-]+$/, '');
    return tidy(s.replace(/[*_`#|]/g, ''));
  }

  /* ---------- Tiếng Anh, tiếng Pháp ----------
     Cùng bộ chữ với tiếng Việt nên phải đoán theo từ. Chỉ nhận câu có dấu ngoặc kép, hoặc đứng sau "Tên:" / gạch đầu dòng. */
  const words = x => new Set(x.split(' '));
  const W_EN = words("i i'm i'll i've i'd you you're you'll you've your yours he he's she she's it it's its we we're they they're the an and are was were be been being do does did don't didn't doesn't not no yes yeah yep nope my mine his her our us him them this that that's these those what what's who why how where when which but if or so of in at for with from have has had will won't would can can't could couldn't should shouldn't just go going gonna wanna come stay leave please sorry thank thanks hello hi hey okay ok wait stop love want need know think let let's never always here there now again good morning night baby darling sweetheart idiot is isn't aren't wasn't to me too then tell look listen shut up down out back hold kiss miss hate really maybe nothing something anything everything about because sure fine right all still well oh wow damn shh run get got take give say said see feel mean much more only one time home about too liar goodbye bye");
  const W_FR = words("je tu il elle nous vous ils elles ne pas est es suis sommes êtes sont ai as avez avons ont un une des du de la le les et mais que qui quoi ce ça cela cette ces c'est moi toi lui oui non merci bonjour bonsoir salut mon ma mes ton ta tes votre notre avec pour dans sur plus jamais toujours bien très trop pourquoi comment où quand viens va vas aller laisse laisse-moi attends arrête reste pardon désolé désolée chéri chérie amour mademoiselle monsieur madame dieu alors rien tout encore ici là si on y en au aux sans être avoir fait fais dis regarde écoute peux veux sais aime t'aime j'ai adieu bien-sûr voilà enfin peut-être aussi même comme personne maintenant demain mignon mignonne idiot idiote fou folle nuit coeur cœur");
  /* Tiếng Đức có nhiều chữ viết giống Anh và Pháp (was, so, man, du, es). Chữ trùng chỉ tính một phần, phải có ít nhất một chữ riêng mới nhận là tiếng Đức. */
  const W_DE = words("ich dich mich dir mir sich er sie wir ihr ihn ihm ihnen euch uns der das den dem ein eine einen einem einer eines kein keine keinen keinem mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen unser unsere nicht nichts nein ja doch noch schon nur auch wenn dass weil aber oder und mit von zu zum zur vom beim auf aus bei nach vor für über unter ohne durch gegen ist sind bin bist seid wäre habe hab hast haben hatte hatten werde wird wirst werden wurde würde kann kannst könnte konnte muss musst müssen soll sollst sollte willst wollte darf darfst mag magst möchte weiß weißt wissen komm kommst kommt kommen geh gehst geht gehen lass lassen sag sagst sagen mach machst macht machen gemacht warte warten gewartet bleib bleibst bleiben schlaf schlafen hör hörst schau sieh siehst sehen gib nimm halt brauche brauchst brauchen verstehe verstehst glaube glaubst denkst dachte tut wer wie wann warum wohin woher wieso welche hierher heute morgen gestern jetzt immer niemals wieder etwas alles jemand niemand gute guten gut nacht abend liebe liebst liebling schatz bitte danke entschuldigung tschüss hallo verdammt scheiße vielleicht wirklich natürlich genau zusammen allein zurück genug leid spät kalt müde schön schnell kleine kleiner mehr sehr viel ganz mal eben denn ach na los weg mann frau augen herz angst"), W_DEX = words("was war so in an am im um will die hat man also des du es hier wo nun nie des la fast hand arm warm bald her");
  const W_VI = words("không khong anh em tôi là và của có cái này một người đi sao gì nhé rồi thì mà cho với nào chị ông bà cô cậu mình con cũng đã được nói thôi vâng dạ ừ hả nha xin chào cảm ơn hay biết yêu ai ra vào lên cả hai ba trong ngoài khi như nha à ạ chưa chết chờ xem hôm nay mai thế nhưng tao");
  const rxViOnly = /[ăđơưìíòóúýạảãằắẳẵặầấẩẫậẻẽẹềếểễệỉĩịỏõọồốổỗộờớởỡợủũụừứửữựỳỷỹỵ]/i;
  const lat = x => (x.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").match(/[\p{Script=Latin}]+(?:['-][\p{Script=Latin}]+)*/gu) || []);
  const topOf = o => Math.max(o.en, o.fr, o.de), topLang = o => (o.de > o.en && o.de > o.fr ? 'de' : o.en >= o.fr ? 'en' : 'fr');
  function score(x) {
    const t = lat(x), o = { n: t.length, en: 0, fr: 0, de: 0, vi: 0 }, caps = new Set((x.normalize('NFC').match(/\p{Lu}[\p{Script=Latin}]*/gu) || []).map(w => w.toLowerCase())); let names = 0, own = 0;
    for (const w of t) { if (W_DE.has(w)) { own++; o.de++; } else if (/^(?:geht|gibt|ist|wie|was|hab|ich|du|wenn|mach|war|nimm|lass|sag|wär|tut)'(?:s|n|ne)$/.test(w)) { own++; o.de++; continue; } else if (W_DEX.has(w)) o.de += .6; if (/[äöüß]/.test(w)) o.de += .6; if (rxViOnly.test(w)) { if (caps.has(w)) names++; o.vi += 2; continue; } if (W_VI.has(w)) o.vi++; if (W_EN.has(w) || /'(?:s|re|ll|ve|m|d|t)$/.test(w)) o.en++; if (W_FR.has(w) || /^(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu)'/.test(w)) o.fr++; if (/[çœëïûôêèùÿ]/.test(w)) o.fr += .6; }
    if (!own) o.de = 0;
    if (names && topOf(o) >= 2) { o.vi -= names * 2; o.n -= names; }   // tên Việt nằm trong câu ngoại ngữ
    return o;
  }
  // hint: các tiếng Anh / Pháp / Đức đã chọn cho nhân vật trong chat này. Trả về 'en', 'fr', 'de' hoặc ''
  function latinLang(x, hint, strict) {
    const o = score(x); if (!o.n) return ''; const top = topOf(o);
    if (o.vi && o.vi >= top) return '';
    if (!top) { const only = hint?.size === 1 ? [...hint][0] : ''; return !strict && only && !o.vi && (o.n > 1 || /[.!?…,—-]\s*$/.test(x)) ? only : ''; }
    if (o.n > 3 && top / o.n < .22 && !hint?.size) return ''; if (strict && (o.n < 2 || top / o.n < .3)) return '';
    if (hint?.has('de') && o.de && o.de >= top * .5 && (hint.size === 1 || o.de >= top)) return 'de'; if (o.de === top && (o.en === top || o.fr === top) && hint?.size === 1) return [...hint][0];
    return topLang(o) === 'de' ? 'de' : o.en === o.fr ? (hint?.size === 1 && !hint.has('de') ? [...hint][0] : 'en') : o.en > o.fr ? 'en' : 'fr';
  }
  // Bỏ [chỉ dẫn], (bản dịch) và vế tiếng Việt đứng sau dấu gạch
  function cleanLatin(raw) {
    const s = raw.replace(/[（(\[［【][^（()）\[\]［］【】]*[）)\]］】]/g, ' '), seg = s.split(/\s+[\/|–—-]+\s+/), keep = seg.filter(x => { const o = score(x); return !o.n || o.vi < topOf(o) || !o.vi; });
    return tidy((keep.length && keep.length < seg.length ? keep.join(' ') : s).replace(/[*_`#|]/g, ''));
  }
  const cleanVi = raw => tidy(raw.replace(/[（(\[［【][^（()）\[\]［］【】]*[）)\]］】]/g, ' ').replace(/[*_`#|]/g, ''));
  // Câu thoại tiếng Việt: có chữ Việt, không phải chữ được nhấn mạnh như "hoàng đế" giữa lời kể
  function viTalk(str, a, b, inner) {
    const t = cleanVi(inner), o = score(t); if (!o.n || (topOf(o) > o.vi)) return ''; const bf = str.slice(0, a);
    if (bf.lastIndexOf('(') > bf.lastIndexOf(')')) return '';
    return /[.!?…~—,-]$/.test(t) || o.n > 4 || /(?:^|[:：,.!?…\]*])\s*$/.test(bf) && (o.n > 1 || !str.slice(b).trim()) ? t : '';
  }
  // Tách câu, không mất chữ nào: ghép lại là ra đúng câu gốc
  const sentsOf = t => t.split(/(?<=[。！？!?][。！？!?…]*)(?![。！？!?…])|(?<=[^.\s]\.)(?=\s)/).filter(x => x.trim());

  // Trả về [{a,b,text}] theo vị trí trong chuỗi của một đoạn văn
  const leadOf = (str, i) => (str.slice(Math.max(0, i - 200), i).match(LEADS) || [])[1] || '';
  /* AI viết tới đâu tool đọc tới đó: đoạn nào đã đọc thì nhớ kết quả, chỉ đọc lại đoạn vừa thêm chữ */
  const remember = (f, keyOf) => { let a = new Map(), b = new Map(); return (...x) => { const k = keyOf(...x); let v = a.get(k); if (v) return v; v = b.get(k) || f(...x); a.set(k, v); if (a.size > 500) { b = a; a = new Map(); } return v; }; };
  const findLines = remember(findLines0, (str, hint) => [...(hint || [])].join() + (hint?.vi ? '1|' : '0|') + str);
  function findLines0(str, hint) {
    const out = []; let m; QUOTES.lastIndex = 0;
    while ((m = QUOTES.exec(str))) {
      const inner = m.slice(1).find(x => x != null), lead = leadOf(str, m.index), at = { a: m.index, b: m.index + m[0].length, lead };
      if (rxAny.test(inner)) { const text = clean(inner); if (count(text)) out.push({ ...at, text, ai: richOf(lead, inner) }); continue; }
      const text = cleanLatin(inner), lang = latinLang(text, hint); if (lang) { out.push({ ...at, text, lang, ai: richOf(lead, inner, lang) }); continue; }
      const vi = hint?.vi && viTalk(str, at.a, at.b, inner); if (vi) out.push({ ...at, text: vi, lang: 'vi', ai: richOf(lead, inner, 'vi') });
    }
    if (out.length) return out;
    // Không có dấu ngoặc kép: chỉ nhận câu đủ dài, để không đọc nhầm một cái tên
    RUN.lastIndex = 0;
    while ((m = RUN.exec(str))) {
      const who = m[0].match(new RegExp(`^[${CYR}]{2,20}(?:\\s[${CYR}]{2,20})?:\\s*`)); if (who) { m[0] = m[0].slice(who[0].length); m.index += who[0].length; if (!m[0].trim()) continue; }
      const t = m[0].replace(/[\s,.、(（:;«„“–-]+$/, x => x.startsWith('.') && rxCyr.test(m[0]) ? x.match(/^\.+/)[0] : ''), n = count(t), ru = !rxCJK.test(t);
      if ((ru ? n >= 8 && /\S\s+\S/.test(t) : n >= 4) || (n >= (ru ? 2 : 1) && /[。！？!?…~]$/.test(t))) { const text = clean(t), lead = leadOf(str, m.index); if (count(text)) out.push({ a: m.index, b: m.index + t.length, text, lead, ai: richOf(lead, t) }); }
    }
    if (out.length) return out;
    // Anh, Pháp không ngoặc kép: "Lucas: I know." hoặc "– Je sais."
    m = str.match(/^(\s*(?:[\p{L}][\p{L} .'’/-]{0,30}[:：]|[–—-])\s*)((?:[\[［【][^\]］】]*[\]］】]\s*)*)([^（(\n]+)/u);
    if (m) { const body = m[2] + m[3], text = cleanLatin(body), lang = score(m[3]).vi ? '' : latinLang(text, hint, true); if (lang) { const x = m[1].length + m[2].length, e = m[1].length + body.trimEnd().length; if (e > x) out.push({ a: x, b: e, text, lang, lead: m[2], ai: richOf(m[2], m[3], lang) }); } }
    // Tiếng Việt không ngoặc kép: "– Em đến rồi à?" hoặc "Lâm: Anh đây."
    if (!out.length && hint?.vi && (m = str.match(/^(\s*(?:([\p{L}][\p{L} .'’/-]{0,30})[:：]|[–—-])\s*)((?:[\[［【][^\]］】]*[\]］】]\s*)*)([^（(\n]+)/u)) && (!m[2] || voices().some(v => v.names.some(n => norm(n) === norm(m[2]))))) {
      const body = m[4].split(/\s[–—-]\s/)[0], text = cleanVi(body), x = m[1].length + m[3].length, e = x + body.trimEnd().length; if (text && score(text).vi && e > x) out.push({ a: x, b: e, text, lang: 'vi', lead: m[3], ai: richOf(m[3], body, 'vi') });
    }
    return out;
  }

  /* ---------- Cảm xúc: suy từ lời dẫn tiếng Việt quanh câu thoại ----------
     Mỗi nhóm lấy tối đa một cách nói, ưu tiên chữ nằm gần câu thoại nhất. */
  const FEEL = [
    ['vol', 'whispering', 'thì thầm|thì thào|thầm thì|nói thầm|rỉ tai|ghé (?:sát )?(?:vào )?tai|kề (?:sát )?tai|bên tai|chỉ đủ (?:cho )?\\S+ nghe'],
    ['vol', 'speaking very softly', 'nói nhỏ|khẽ (?:nói|đáp|hỏi|gọi|bảo)|nhỏ giọng|hạ giọng|lí nhí|nhỏ xíu|nhỏ như muỗi|khe khẽ'],
    ['vol', 'mumbling', 'lẩm bẩm|lầm bầm|làu bàu|lầu bầu|ậm ừ|nói lí nhí'],
    ['vol', 'shouting', 'hét|gào|quát|gầm|la lên|la lớn|thét|rống'],
    ['vol', 'calling out loudly', 'gọi to|gọi lớn|nói to|lớn tiếng|cao giọng(?! bất thường| đầy)'],
    ['tone', 'hoarse, husky voice', 'khàn(?: khàn| đặc)?|rè(?: đặc)?|khản|đặc quánh|khô khốc'],
    ['tone', 'low, deep voice', 'trầm thấp|trầm khàn|giọng trầm|trầm giọng|trầm trầm'],
    ['tone', 'voice trembling', 'run rẩy|run run|giọng run|run giọng|run lên|lạc giọng|lạc đi|vỡ ra'],
    ['tone', 'voice catching in the throat', 'nghẹn(?: ngào| lại| giọng)?'],
    ['tone', 'sleepy, drowsy', 'ngái ngủ|buồn ngủ|ngáp|mơ màng|lơ mơ|chưa tỉnh'],
    ['tone', 'drunk, slurred', 'say khướt|say mèm|ngà ngà|lè nhè|men rượu'],
    ['mood', 'angry', 'giận dữ|tức giận|nổi giận|phẫn nộ|nghiến răng|gằn|cáu|bực (?:bội|tức|mình)|điên tiết|gắt(?: gỏng| lên)?|bùng nổ|nổi đóa'],
    ['mood', 'sulking, childishly pouting', 'hờn dỗi|giận dỗi|dỗi|phụng phịu|bĩu môi|phồng má|hậm hực'],
    ['mood', 'coaxing and affectionate, slightly spoiled', 'làm nũng|nũng nịu|nũng|vòi vĩnh|dụi|cọ (?:cọ|má|đầu)|mè nheo'],
    ['mood', 'jealous, bitter', 'ghen(?: tuông| tị)?|chua (?:loét|chát)|ghen tức'],
    ['mood', 'teasing, playful', 'trêu(?: chọc| ghẹo)?|ghẹo|tinh nghịch|tinh quái|ranh mãnh|đùa|nháy mắt|láu lỉnh'],
    ['mood', 'mocking, sarcastic', 'mỉa mai|châm biếm|chế giễu|giễu cợt|châm chọc|nhếch (?:môi|mép)|cười khẩy|khinh khỉnh'],
    ['mood', 'shy, embarrassed', 'ngượng(?: ngùng| nghịu)?|xấu hổ|đỏ mặt|bẽn lẽn|thẹn(?: thùng)?|vành tai (?:đỏ|ửng)|tai đỏ|ấp úng'],
    ['mood', 'pleading', 'van (?:xin|nài|lơn)|cầu xin|nài nỉ|năn nỉ|khẩn cầu|cầu khẩn'],
    ['mood', 'sincere, earnest', 'thành khẩn|chân thành|nghiêm túc|trịnh trọng|kiên định|chắc nịch'],
    ['mood', 'frightened, panicked', 'sợ hãi|hoảng (?:hốt|loạn|sợ)|hốt hoảng|kinh hãi|hoảng'],
    ['mood', 'worried, concerned', 'lo lắng|lo âu|sốt ruột|cuống(?: quýt| lên)?|bất an|xót(?: xa)?'],
    ['mood', 'surprised', 'ngạc nhiên|không tin nổi|há hốc|choáng váng|sửng sốt|kinh ngạc|bất ngờ|tròn mắt|ngỡ ngàng|sững (?:sờ|người)'],
    ['mood', 'excited, delighted', 'phấn khích|sung sướng|tươi cười|khoái chí|hào hứng|hớn hở|reo|vui (?:vẻ|sướng|mừng)|mừng rỡ|háo hức|rạng rỡ|hạnh phúc|sáng bừng'],
    ['mood', 'sad, wistful', 'buồn(?: bã| rầu)?|u sầu|tủi thân|ấm ức|uất ức|đau (?:lòng|đớn|khổ)|thất vọng|hụt hẫng|cô đơn|chua xót'],
    ['mood', 'tired, weary', 'mệt mỏi|uể oải|rã rời|kiệt sức|mỏi mệt'],
    ['mood', 'proud, smug', 'đắc ý|hãnh diện|ưỡn ngực|tự hào|kiêu ngạo|tự mãn|vênh'],
    ['mood', 'hesitant', 'ngập ngừng|do dự|lưỡng lự|chần chừ|lắp bắp|ấp a ấp úng'],
    ['mood', 'holding back tears', 'kìm (?:nén )?nước mắt|cố không khóc|đỏ hoe|hoe đỏ|rưng rưng|ngấn (?:lệ|nước)|tắc tiếng|nuốt nghẹn'],
    ['mood', 'crying', 'khóc|nức nở|sụt sùi|thút thít|nước mắt|rơi lệ|mếu máo'],
    ['mood', 'low and threatening', 'uy hiếp|hăm he|đầy nguy hiểm|sát khí|gằn giọng|đe dọa|đe doạ|cảnh cáo|hăm dọa|hạ thấp tông'],
    ['mood', 'suppressed anger, tense', 'kìm nén|ghìm giọng|kiềm chế|nén giận|căng cứng'],
    ['mood', 'flat and emotionless', 'phẳng (?:lỳ|lì|lặng)|vô cảm|không (?:chút )?cảm xúc|chết lặng|trống rỗng|giọng rỗng'],
    ['mood', 'cold, distant', 'lạnh lùng|lạnh nhạt|lạnh băng|lạnh tanh|lạnh ngắt|giọng lạnh|hờ hững|dửng dưng|thờ ơ'],
    ['mood', 'awkward, forced smile', 'cười gượng|gượng gạo|gượng cười|sượng(?: trân)?|lúng túng|bối rối'],
    ['mood', 'bitter, self-mocking', 'tự giễu|cười (?:chua chát|khổ|đắng|buồn)|chua chát|cay đắng'],
    ['mood', 'pretending to be fine, slightly fake', 'cố tỏ ra|giả vờ|vờ như|hơi giả|tỏ vẻ (?:bình thường|không sao)|chữa cháy'],
    ['mood', 'suspicious, probing', 'nghi ngờ|nghi hoặc|ngờ vực|dò xét|thăm dò|hoài nghi|dò hỏi'],
    ['mood', 'fragile, vulnerable', 'mong manh|yếu ớt|yếu đuối|dễ tổn thương'],
    ['mood', 'resigned, helpless', 'bất lực|buông xuôi|cam chịu|bỏ cuộc'],
    ['mood', 'warm, reassuring', 'an ủi|trấn an|gần gũi|(?<!(?:cháo|trà|sữa|nước|phòng|chăn|cơm|canh|nhà|áo|gió|nắng) )ấm áp|vỗ về|dỗ dành'],
    ['mood', 'tender, loving', 'dịu dàng|âu yếm|trìu mến|cưng chiều|ôn nhu|yêu chiều|nâng niu|êm ái|hôn'],
    ['tone', 'out of breath, short halting phrases', 'hụt hơi|đứt hơi|thở không ra hơi|đứt quãng'],
    ['tone', 'pitch jumping up', 'vút cao(?: giọng)?|cao vút|cao giọng bất thường|lạc tông'],
    ['pace', 'speaking fast, rushed', 'nói nhanh|dồn dập|liến thoắng|nói một hơi|vội vã|vội vàng|gấp gáp|tuôn (?:ra|trào)'],
    ['pace', 'speaking slowly, stressing each word', 'chậm rãi|(?:nhấn|gằn|nhả|tách) từng|từng chữ|từng tiếng một|rành rọt|thong thả'],
    ['pace', 'dragging out the words', 'kéo dài (?:chữ|giọng|âm|từng)|ngân dài|dài giọng'],
    ['pace', 'trailing off at the end', 'nhỏ dần|buông lơi|tan dần|bỏ lửng|lửng lơ|lịm dần'],
    ['lead', 'huffing through the nose', 'thở hắt ra bằng mũi|hừ(?: mũi| lạnh| nhẹ| một tiếng)?|khịt mũi'],
    ['lead', 'sighing', 'thở dài|thở hắt(?: ra)?|thở phào'],
    ['lead', 'inhaling deeply', 'hít (?:vào )?(?:một )?(?:hơi )?(?:thật )?sâu|hít (?:vào )?một hơi(?: thật)?(?: sâu)?'],
    ['lead', 'gasping', 'hít gấp|hít vào gấp|giật mình|giật thót|hít một ngụm khí lạnh'],
    ['lead', 'swallowing nervously', 'nuốt (?:nước bọt|khan)|yết hầu \\S+'],
    ['lead', 'clear throat', 'hắng giọng|đằng hắng|ho khan'],
    ['lead', 'sobbing', 'nức nở|nấc(?: lên| nghẹn)?'],
    ['lead', 'panting', 'thở dốc|thở gấp|hổn hển|thở hồng hộc'],
    ['lead', 'yawning', 'ngáp'],
    ['lead', 'laughing', 'cười (?:lớn|to|vang|phá lên|ha hả|sằng sặc|rộ)|phá lên cười'],
    ['lead', 'chuckling', 'bật cười|cười khẽ|khẽ cười|phì cười|cười trầm|cười thành tiếng|(?:cười )?khúc khích'],
    ['lead', 'groaning', 'rên(?: rỉ| khẽ| lên)?'],
    ['mood', 'relieved', 'nhẹ nhõm|thở phào|trút được'],
    ['mood', 'strained, in pain', 'đau đến|nén đau|chịu đau|gồng mình|cắn răng'],
    ['mood', 'absent-minded, distant', 'lơ đãng|thẫn thờ|thất thần|mất hồn'],
    ['mood', 'casual, matter-of-fact', 'thản nhiên|bình thản|tỉnh bơ|như không có gì|thuận miệng'],
    ['mood', 'tentative, careful', 'dè dặt|rón rén|cẩn thận từng|thăm chừng'],
    ['mood', 'guilty, apologetic', 'hối lỗi|áy náy|có lỗi|hối hận|ăn năn'],
    ['mood', 'longing', 'nhớ nhung|lưu luyến|quyến luyến|khao khát'],
    ['mood', 'possessive, intense', 'chiếm hữu|bá đạo|không cho phép'],
    ['mood', 'low and seductive', 'quyến rũ|mời gọi|câu dẫn|mê hoặc|ám muội|mờ ám|tình tứ|lả lơi|gợi tình'],
    ['mood', 'impatient', 'mất kiên nhẫn|thiếu kiên nhẫn|sốt sắng'],
    ['mood', 'cold, humorless laugh', 'cười (?:nhạt|lạnh|khan)(?: nhẽo)?'],
    ['mood', 'thoughtful, lost in thought', 'trầm ngâm|trầm tư|đăm chiêu|suy tư|nghĩ ngợi|ngẫm nghĩ'],
    ['mood', 'curious', 'tò mò|hiếu kỳ'],
    ['mood', 'disgusted', 'ghê tởm|kinh tởm|chán ghét|ghét bỏ|khinh bỉ|khinh miệt'],
    ['mood', 'stern, commanding', 'ra lệnh|nghiêm giọng|nghiêm nghị|nghiêm khắc|dứt khoát|quát khẽ'],
    ['mood', 'moved, touched', 'cảm động|xúc động|bồi hồi'],
    ['mood', 'gentle, soft', 'nhẹ nhàng|nhẹ giọng|dịu giọng|mềm giọng|giọng (?:mềm|dịu)(?: đi| lại| xuống)?'],
    ['tone', 'stuffy nose from crying', 'nghẹt mũi|nghèn nghẹt|sụt sịt'],
    ['tone', 'speaking through clenched teeth', 'qua kẽ răng'],
    ['tone', 'muffled voice', 'giọng nghẹt|vùi mặt|úp mặt|rúc (?:mặt|đầu)'],
    ['snd', 'smiling while speaking', 'mỉm cười|vừa cười vừa nói|cười nhẹ|cười hiền|cong (?:môi|mắt|khóe)|cười'],
    ['mood', "hateful, venomous", "căm (?:hận|ghét|phẫn)|hằn học|cay nghiệt|oán hận|thù hận|hận thù|độc địa"],
    ['mood', "contemptuous, looking down", "khinh (?:thường|bạc|khi)|coi thường|xem thường|rẻ rúng"],
    ['mood', "mocking, sarcastic", "chế nhạo|nhạo báng|cà khịa|xéo xắt|móc mỉa"],
    ['mood', "curt, clipped", "cộc lốc|cụt lủn|nhát gừng|cục cằn|cộc cằn"],
    ['mood', "reproachful, hurt", "trách (?:móc|cứ|hờn)|oán (?:trách|giận)|hờn trách|giọng trách"],
    ['mood', "grumbling fondly", "cằn nhằn|càu nhàu|lải nhải|mắng yêu|la rầy"],
    ['mood', "encouraging, uplifting", "động viên|khích lệ|cổ vũ|tiếp thêm"],
    ['mood', "caring, attentive", "quan tâm|ân cần|săn sóc|lo cho"],
    ['mood', "sincere, earnest", "tha thiết|thiết tha|thề (?:thốt|nguyền)?|khẩn thiết"],
    ['mood', "flirtatious, playful", "tán tỉnh|thả thính|cợt nh[ảã]|ve vãn|đưa đẩy|bỡn cợt"],
    ['mood', "despairing, hollow", "tuyệt vọng|vô vọng|suy sụp"],
    ['mood', "full of regret", "tiếc nuối|nuối tiếc|hối tiếc"],
    ['mood', "tentative, careful", "e dè|rụt rè|dè chừng|khép nép|nhút nhát"],
    ['mood', "restless, on edge", "bồn chồn|nôn nóng|thấp thỏm|căng thẳng|đứng ngồi không yên"],
    ['mood', "content, satisfied", "mãn nguyện|thỏa mãn|thoả mãn|hài lòng|ưng ý"],
    ['mood', "gloating", "hả hê|khoái trá"],
    ['mood', "proud, smug", "khoe(?: khoang| mẽ)?|huênh hoang|vênh váo"],
    ['mood', "confident, assured", "tự tin|chắc chắn|quả quyết"],
    ['mood', "grateful, heartfelt", "biết ơn|cảm kích|đội ơn"],
    ['mood', "admiring, impressed", "ngưỡng mộ|thán phục|khâm phục|trầm trồ"],
    ['mood', "nostalgic, far away", "hoài niệm|hồi tưởng|hoài cổ"],
    ['mood', "fragile, vulnerable", "ốm yếu|yếu (?:xìu|đi|dần)|thều thào|hấp hối"],
    ['mood', "bored, fed up", "chán (?:nản|chường|ngán)|ngán ngẩm|ngao ngán"],
    ['mood', "annoyed", "bực dọc|khó chịu|cau có|nhăn nhó"],
    ['mood', "urgent, hurrying them", "thúc giục|hối thúc|giục(?: giã)?|khẩn trương|cấp bách|khẩn cấp"],
    ['mood', "careless, shrugging it off", "bất cần|phớt đời|mặc kệ|nhún vai"],
    ['mood', "provocative, daring them", "thách (?:thức|đố)|khiêu khích|khích tướng"],
    ['mood', "firm, resolute", "cứng rắn|kiên quyết|cương quyết|đanh thép|kiên cường"],
    ['mood', "respectful, polite", "lễ phép|lễ độ|cung kính|kính cẩn|kính trọng|khúm núm"],
    ['mood', "formal and distant", "khách sáo|xã giao|xa cách|giữ khoảng cách"],
    ['mood', "flattering, ingratiating", "nịnh(?: nọt| bợ| đầm)?|lấy lòng|xu nịnh"],
    ['mood', "evasive, hiding something", "nói dối|lảng tránh|đánh trống lảng|né tránh|lấp liếm|chống chế"],
    ['mood', "mysterious, hinting", "bí ẩn|thần bí|úp mở|bí hiểm"],
    ['mood', "pitying", "thương (?:hại|xót)|xót thương|tội nghiệp"],
    ['mood', "sympathetic, understanding", "đồng cảm|cảm thông|thông cảm|thấu hiểu"],
    ['mood', "hurt, wounded", "(?<!dễ )(?:bị )?tổn thương|đau nhói"],
    ['mood', "calm, composed", "(?:điềm|bình) tĩnh|điềm (?:nhiên|đạm)|ung dung|từ tốn"],
    ['mood', "teasing, playful", "hóm hỉnh|dí dỏm|lém lỉnh|tếu táo"],
    ['mood', "lazy, languid", "lười (?:biếng|nhác)|biếng nhác|lờ đờ"],
    ['mood', "strained, in pain", "đau đầu|nhức đầu|đau nhức"],
    ['mood', "hopeful, expectant", "mong (?:chờ|đợi|mỏi)|trông (?:chờ|đợi)|hy vọng|hi vọng|kỳ vọng"],
    ['mood', "passionate, burning", "say (?:mê|đắm)|cuồng nhiệt|nồng nàn|mãnh liệt|nồng cháy"],
    ['mood', "manic, unhinged", "điên (?:cuồng|dại|loạn)|phát điên|mất trí"],
    ['mood', "obsessive, fixated", "ám ảnh|cố chấp|cuồng si|si mê"],
    ['vol', 'speaking very softly', 'nói khẽ|khẽ giọng|khẽ khàng'],
    ['tone', 'slightly nasal voice', 'giọng mũi'],
    ['mood', 'frightened, panicked', 'khiếp sợ|kinh sợ|run sợ|khiếp đảm'],
    // Chỉ dùng khi người dùng tự tả giọng, không suy từ lời dẫn
    ['base', 'warm, low voice', 'trầm ấm'], ['base', 'clear, bright voice', 'trong trẻo|trong veo|giọng sáng'], ['base', 'slightly nasal', 'âm mũi|giọng mũi'],
    ['base', 'energetic', 'năng lượng|năng động|sôi nổi'], ['base', 'gruff, blunt', 'cộc cằn|cục cằn|cộc lốc|cục súc|thô lỗ'], ['base', 'insecure', 'tự ti|rụt rè|nhút nhát'],
    ['base', 'calm, composed', 'điềm tĩnh|bình tĩnh|điềm đạm|trầm tĩnh|trầm ổn'], ['base', 'mature', 'chững chạc|trưởng thành'], ['base', 'youthful', 'trẻ con|trẻ trung|thiếu niên|thiếu nữ'], ['base', 'lazy, languid', 'lười biếng|lười nhác|biếng nhác'], ['base', 'arrogant, confident', 'ngạo mạn|cao ngạo|tự tin'], ['base', 'gentle', 'hiền|nhẹ nhàng|mềm mại']
  ].map(([g, c, x]) => [g, c, new RegExp(`(?<![\\p{L}])(?:${x})(?![\\p{L}])`, 'giu')]);
  const NEG = /(?:không|chẳng|chưa|đừng|chớ|hết|nín|thôi|nhịn)\s+(?:hề\s+|còn\s+|được\s+|thể\s+)?$/iu;
  const SMILE = 'smiling while speaking', noSmile = /angry|anger|threat|cold|crying|tears|frightened|mocking|awkward|bitter|emotionless/;
  const level = b => /(?:hơi|thoáng|chút|có phần)\s+$/iu.test(b) ? 'slightly ' : /(?:cực kỳ|vô cùng|tột cùng|hết sức|quá đỗi)\s+$/iu.test(b) ? 'extremely ' : '';
  function hits(text) { const o = []; FEEL.forEach(([g, c, rx], pr) => { rx.lastIndex = 0; let m; while ((m = rx.exec(text))) if (!NEG.test(text.slice(Math.max(0, m.index - 16), m.index))) o.push({ g, c: (g === 'mood' || g === 'tone') && !/slightly/.test(c) ? level(text.slice(Math.max(0, m.index - 14), m.index)) + c : c, pr, at: m.index, end: m.index + m[0].length }); }); return o.filter(x => !o.some(y => y !== x && y.g === x.g && y.at <= x.at && y.end >= x.end && (y.end - y.at > x.end - x.at || y.pr < x.pr))); }
  function scanFeel(text, near) {            // near: 'end' = chữ ở cuối gần câu thoại hơn
    const best = {};
    for (const x of hits(text)) { if (x.g === 'base') continue; x.d = near === 'end' ? text.length - x.end : x.at; (best[x.g] ||= []).push(x); }
    for (const g in best) best[g].sort((p, q) => p.d - q.d || p.pr - q.pr);
    return best;
  }
  // Người dùng tả giọng bằng tiếng Việt -> chỉ dẫn tiếng Anh
  const describe = t => [...new Set(hits(t).sort((a, b) => a.at - b.at).filter(x => x.g !== 'lead').map(x => x.c))].filter((c, i, l) => c !== SMILE || !l.some(x => noSmile.test(x))).slice(0, 4).join(', ');

  /* Chỉ dẫn do AI ghi trong [...]: tiếng Anh thì giữ, tiếng Việt thì đổi sang tiếng Anh. Không hiểu thì bỏ, để Fish không đọc nhầm */
  const RX_BR = /[\[［【]\s*([^\[\]［］【】:|\n]{2,90}?)\s*[\]］】]/g;
  const LEADS = /((?:[\[［【][^\[\]［］【】:|\n]{2,90}[\]］】]\s*)+)$/;
  // Từ điển sắc thái: chỉ dẫn tiếng Việt | lời dặn diễn viên cho Fish, dấu + là tách thành nhiều ngoặc
  const LEX = new Map(), LEXP = new Map();
  for (const x of `giọng trầm vang lồng ngực|deep resonant chest voice
giọng ấm dịu, tròn vành|warm rounded voice
giọng khàn nhẹ, có hạt cát|slightly husky, gravelly voice
giọng khàn đặc, vỡ tiếng|very hoarse, voice cracking
giọng trong, sáng, sắc nét|clear, bright, crisp voice
giọng mỏng, mong manh|thin, fragile voice
giọng nhiều hơi, mềm nhòe|breathy, soft voice
giọng có âm mũi nhẹ|slightly nasal voice
giọng đanh, sắc lạnh|hard, cold, cutting voice
giọng rỗng, khô khốc, vô hồn|hollow, dry, lifeless voice
giọng lè nhè, nặng mí, ngái ngủ|sleepy, mumbling, half awake
nói sát mic, thân mật gần gũi|close to the ear, intimate and quiet
hơi lùi lại, âm thoang thoảng xa|distant, as if from across the room
nghẹn lại ở cổ họng|throat tight, words catching
nén hơi ở lồng ngực|breath held in, chest tight
vang nhẹ, rõ chữ như nói trước đám đông|projecting clearly, as if to a crowd
che miệng/nói khẽ sợ người khác nghe thấy|hushed, afraid of being overheard
rất nhỏ, gần như hơi thở|barely audible, almost only breath
nhỏ nhẹ, giữ riêng tư|quiet and private
vừa phải, đời thường|casual, everyday tone
dầy, có lực, vững chãi|full, firm, steady voice
mạnh, gắt, vang|loud and sharp
bùng nổ hết cỡ nhưng không bể giả tạo|exploding with raw emotion
tắt dần âm lượng về cuối câu|voice fading away toward the end
hạ sâu xuống quãng thấp|dropping to a low pitch
thấp đều, phẳng|low, flat, even
trung tính tự nhiên|natural and relaxed
hơi nâng tông, cảnh giác hoặc tươi hơn|pitch slightly raised, alert
vút cao đột ngột|pitch suddenly jumping up
lạc tông / vỡ nốt nhẹ do xúc động|voice cracking with emotion
lên xuống uyển chuyển, sinh động|lively, melodic intonation
thả lỏng hoàn toàn|completely relaxed
hơi căng giữ phép|polite, slightly tense
căng cứng, nghiến hàm|tense, jaw clenched
rung nhẹ không kiểm soát|voice shaking uncontrollably
chặt nghẹn, không bật hết hơi được|choked, unable to get the breath out
dư âm cuối câu|long-break
im lặng nín thở|long-break+holding their breath, tense
im lặng lạnh ngắt|long-break+cold, shutting the other person out
im lặng nặng trĩu|long-break+heavy with sorrow
im lặng ấm, bình yên|long-break+warm and peaceful
im lặng chấp nhận|long-break+quiet acceptance
im lặng lơ đãng|long-break+absent, lost in thought
tăng tốc dồn dập|speeding up, words tumbling out
chậm đều nặng nhọc|slow and heavy, each word an effort
chậm dần về cuối câu|slowing down toward the end
nhanh rồi phanh gấp|rushing, then stopping short
đều đều máy móc có chủ đích|deliberately flat, forcing calm
đứt nhịp từng cụm ngắn|short broken bursts, fighting for breath
hít vào sâu, nén lại|inhaling deeply+holding something back
hít gấp, ngắn|gasping
hít nhẹ qua kẽ răng|sharp hiss of breath through the teeth
thở ra nhẹ, xoa dịu|exhaling softly+gentle, soothing
thở dài mệt mỏi, nặng|sighing+tired, weary
thở dài rất khẽ, gần như vô thanh|sighing softly+quietly sad
thở hắt ra bằng mũi|huffing through the nose
thở run, không đều|shaky, uneven breathing
hụt hơi, nói đứt quãng|panting+out of breath, short halting phrases
bật hơi cười khẽ qua mũi|chuckling softly
thở phào nhẹ nhõm, giọng mềm đi|sighing+relieved, voice softening
nuốt nước bọt, chột dạ|swallowing nervously+uneasy, caught out
hắng giọng nhỏ|clear throat
tặc lưỡi nhẹ|clicking tongue+mildly annoyed
bập môi/mím môi rồi mới mở lời|break+reluctant, forcing the words out
chép miệng bất lực|clicking tongue+resigned
nghẹn ở cổ, ngắt chữ|choked up, swallowing before each word
tiếng cười tắt đột ngột|chuckling+break+smile gone, suddenly grave
cười nhạt, không có hơi ấm|cold, humorless laugh
cười rung vai, bật hơi thật|laughing+laughing helplessly while talking
ngáp nhẹ / giọng dính chữ|yawning+sleepy, words slurring together
hơi rùng mình / giọng run lập cập|shivering, voice trembling
vấp chữ nhẹ rồi lướt qua|stumbling slightly, talking a bit too fast
nói lắp âm đầu|stammering, flustered
giọng hơi gãy / vỡ nốt nhẹ|voice cracking slightly
nuốt mất âm cuối|swallowing the last word, trailing off
kéo dài nguyên âm suy tư|thoughtful, dragging out the vowels
tự ngắt ngang câu|abruptly cutting off
lắng đọng, sâu thẳm|still and deep, unhurried
trầm ấm, man mác buồn|low and warm, faintly sad
hoài niệm, giọng xa xăm|nostalgic, voice far away
thanh thản, buông bỏ nhẹ tênh|serene, letting go lightly
chấp nhận đầy xót xa|painful acceptance, soft voice
ấm lạnh đan xen|warm, with a quiet sadness underneath
bâng khuâng, ngập ngừng mơ hồ|wistful, unsure, drifting
bình yên tĩnh tại|peaceful, slow and even
trưởng thành, trầm tĩnh sau mất mát|calm and quiet, after a great loss
đêm khuya, thủ thỉ với chính mình|murmuring to themselves late at night
chênh vênh, lửng lơ|uncertain, sentence left hanging
dịu lại sau cơn bão|drained but calm, soft after crying
chiêm nghiệm, chậm và thấm|reflective, slow, letting words sink in
tủi thân, nhỏ lại|feeling wronged, small shaky voice
hụt hẫng, tụt tông|let down, voice sinking
trống rỗng, rỗng tuếch|numb and empty
run giọng, sắp vỡ òa|voice shaking, about to burst into tears
nghẹn ngào, tắc nghẽn|choking back sobs, pausing to breathe
khóc nức nở, nấc nhẹ|sobbing+crying, hiccuping between words
cười chua chát, tự giễu|bitter laugh, mocking themselves
cô độc, lọt thỏm|lonely, thin quiet voice
tuyệt vọng lặng lẽ|quiet despair, giving up
xót xa, thương cảm sâu|aching with sympathy, soft voice
ân hận, day dứt|full of remorse, heavy voice
van nài mong manh|fragile pleading, breath short
bất lực, buông tay|helpless, voice giving out
bực dọc, cáu gắt nhẹ|irritated, slightly snappy
tức giận kìm nén, gằn thấp|low growl, anger held in the throat
nghiến răng, giọng siết chặt|speaking through clenched teeth
bùng nổ, phẫn nộ tột độ|exploding with rage, shouting
phẫn uất vì bất công|indignant, shaking with injustice
lạnh lùng, đóng băng|icy, precise, distant
phẳng lỳ, hết hy vọng|flat, past caring
khinh bỉ ngầm|quiet contempt, faint sneer
mỉa mai, châm chọc sắc|sharply sarcastic
nhại giọng châm biếm|mimicking the other person mockingly
đe dọa êm ái|soft, calm menace
tuyệt giao, dứt khoát|final, cold and decisive
sượng trân, đóng băng|break+frozen, stiff and unnatural
cười gượng, chữa cháy|nervous forced laugh, covering up
cao giọng giả tạo|fake cheerfulness, pitch too high
lúng túng, luống cuống|flustered, tripping over words
ngập ngừng, e dè|hesitant, testing the waters
chột dạ, lảng tránh|guilty, evasive, talking a little fast
nói lí nhí, xấu hổ|mumbling, embarrassed
ngượng ngùng dễ thương|shy, bashful little laugh in the voice
tự ái, quay ngoắt|offended, curt, pretending not to care
nói dối vụng về|lying badly, overexplaining
cười mỉm bằng giọng|a smile in the voice
vui nhẹ, an nhiên|lightly happy, at ease
hào hứng, rạng rỡ|excited, glowing
vỡ òa hạnh phúc|overjoyed, laughing and near tears
dịu dàng, vỗ về|tender, soothing
ân cần, chở che|caring and protective, steady
thân mật, thủ thỉ gần tai|murmuring close to the ear
trìu mến, nâng niu|adoring, gentle, slow
tự hào lặng lẽ|quietly proud
biết ơn chân thành|sincerely grateful
nhẹ nhõm, trút gánh|relieved, as if a weight is gone
tinh nghịch, lém lỉnh|mischievous, playful rhythm
cà khịa thân quen|friendly teasing
cười nửa miệng, ẩn ý|smirking, suggestive pause
tự tin bình thản|calm confidence
trêu ghẹo mềm mỏng / thả thính|softly flirtatious, low voice with a smile
kiêu kỳ, sang chảnh|elegant and haughty
bướng bỉnh, ngang ngạnh|stubborn, defiant
bất an âm ỉ|uneasy, shallow breath
thì thầm hoảng sợ|terrified whisper, rushed
run rẩy, lạc giọng|trembling, voice cracking
hoảng loạn, thở dốc|panting+panicked, words breaking up
dè chừng, cảnh giác|wary, guarded, slow
nghi ngờ, dò xét|suspicious, probing
giật mình thảng thốt|gasping+startled
lạnh gáy, kinh hoàng|horrified, voice gone hoarse
ngơ ngác, chưa kịp tải|blank, confused
sửng sốt, không tin nổi|stunned, in disbelief
bàng hoàng, sụp đổ|long-break+shattered, thin hollow voice
vỡ lẽ, chợt hiểu ra|break+slowly realizing the truth
kinh ngạc, trầm trồ|amazed, in awe
vừa cười nhẹ vừa xót xa|smiling, with pain underneath
mắng gay gắt nhưng ẩn lo lắng|scolding harshly out of worry
lạnh lùng nhưng giọng hơi run|trying to stay cold, voice slightly shaking
tỏ ra vô tư để giấu ghen tuông/tổn thương|pretending not to care, hiding hurt
chúc phúc nhưng nén cay đắng|gentle, swallowing bitterness
dịu dàng nhưng dứt khoát từ chối|kind but firm refusal
thở phào nhưng còn ám ảnh|sighing+relieved but still shaken
giận dữ trộn bất lực|angry and helpless, close to breaking
tự hào nhưng ngượng ngùng|proud but embarrassed
căm ghét pha chút tiếc nuối|bitter hatred, with a trace of regret
đau lòng nhưng cố bình thản|heartbroken, forcing a calm voice
giọng nghẹt, vùi mặt|muffled voice
sụt sịt|sniffling
hạ tông cuối câu|pitch dropping at the end, final
nhướn nhẹ cuối câu|slight rising tone at the end
lướt nhanh cho qua|brushing past it quickly, evasive
luyến nhẹ, mềm giọng|soft, gliding tone
đổi ý giữa chừng|changing mind mid-sentence
nói vọng từ xa|calling from a distance
hơi say, lơi nhịp|slightly drunk, loose rhythm
run vì lạnh|shivering from the cold, voice trembling
xuống nước, cầu hòa|softening, trying to make peace
im lặng chờ đợi|long-break+waiting for an answer
cười bật thành tiếng|laughing
giọng hơi gãy|voice cracking slightly
lạc tông nhẹ|voice slipping off pitch slightly
nói nhỏ, kìm nén|speaking very softly, holding back
giọng khàn nhẹ, mới ngủ dậy|slightly hoarse, soft, just woke up
mệt rã rời, thiếu hơi|exhausted, short of breath
bâng khuâng, ngập ngừng|wistful, hesitant
xót xa, thương cảm|aching with sympathy
nhấn chậm từng chữ|speaking slowly, stressing each word
cảnh cáo trầm thấp|low, warning tone
gồng bình tĩnh|forcing calm, voice tight
cưng chiều, xuống giọng|doting, voice lowered and soft
dỗ dành mềm mỏng|coaxing gently, soothing
trầm thấp, áp sát|low, deep voice, very close
ghen ngầm, sắc lạnh|quietly jealous, cold edge
kìm nén rung động|holding back tender feelings, voice slightly unsteady
ấm lòng bất ngờ|touched, pleasantly surprised
tỏ ra vô tư để giấu ghen tuông|casual on the surface, jealous underneath
trêu chọc nhưng ẩn nghiêm túc|teasing, but serious underneath
cười xòa nhưng đang tự ái|laughing it off, pride stung
cằn nhằn nhưng đang cưng chiều|grumbling fondly
cười khẩy, khinh nhẹ|scoffing, slightly contemptuous
nức nở|sobbing`.split('\n')) { const [vi, en] = x.split('|'), k = vi.normalize('NFC'), v = en.split('+'); LEX.set(k, v); for (const p of k.split(/\s*[,\/]\s*/)) if (p.length > 4 && !LEXP.has(p)) LEXP.set(p, v); }
  const secOf = t => { const m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:s|giây)/i); return m ? Math.min(5, +m[1].replace(',', '.')) : 0; };
  function tagCues(t) {
    t = tidy(t.normalize('NFC')); const low = t.toLowerCase(), out = [], sec = low.match(/(\d+(?:[.,]\d+)?)\s*(?:s|giây)/);
    if (/^(?:long[- ]?break|long pause)$/.test(low)) return ['long-break']; if (/^(?:break|pause|short pause)$/.test(low)) return ['break'];
    if (rxAny.test(t)) return [];
    const bareTag = tidy(low.replace(/\d+(?:[.,]\d+)?\s*(?:s|giây)\+?/g, '')), exact = LEX.get(bareTag); if (exact) return exact;
    if (/^(?:ngắt ngang|tự ngắt)/.test(low)) out.push('abruptly cutting off');
    else if (/(?<!\p{L})(?:ngắt|nghỉ|dừng|khựng|im lặng|lặng|dư âm)(?!\p{L})/u.test(low)) out.push((sec ? +sec[1].replace(',', '.') >= .8 : /im lặng|nghỉ dài|nặng nề/.test(low)) ? 'long-break' : 'break');
    if (/^(?:nhấn|nhấn mạnh|nhấn giọng|emphasis)$/.test(low)) return ['emphasis'];
    const hs = hits(low), lead = hs.find(x => x.g === 'lead'); let c = [...new Set(hs.filter(x => x.g !== 'lead').sort((a, b) => a.at - b.at).map(x => x.c))]; if (c.some(x => noSmile.test(x))) c = c.filter(x => x !== SMILE);
    if (/laugh|chuckl/.test(lead?.c)) c = c.filter(x => x !== SMILE); if (lead) out.push(lead.c); if (c.length) out.push(c.slice(0, 3).join(', '));
    if (!out.length) for (const p of bareTag.split(/\s*[,\/;]\s*|\s+(?:nhưng|vừa)\s+/)) if (LEXP.has(p)) return LEXP.get(p);
    if (!out.length && /^[a-z][a-z ,'’-]+$/i.test(t)) out.push(low);
    return out;
  }
  const SOUND = /^(?:break|exhaling|clicking tongue|sharp hiss|sniffling|groaning|long-break|sighing|gasping|sobbing|panting|laughing|chuckling|clear throat|yawning|huffing|inhaling|swallowing)/;
  const br = c => `[${c}]`;
  // Dựng câu gửi Fish từ câu có sẵn [...]: đặt chỉ dẫn đúng chỗ, tối đa 2 cho mỗi vế
  function richOf(lead, inner, lang) {
    const parts = []; let last = 0, m, n = 0; const src = lead + inner; RX_BR.lastIndex = 0; const add = x => { const t = lang === 'vi' ? cleanVi(x) : lang ? cleanLatin(x) : clean(x); if (t && (lang ? /\p{L}/u.test(t) : count(t) || /^[。！？!?…~—.，、,]+$/.test(t))) parts.push({ t }); };
    while ((m = RX_BR.exec(src))) { add(src.slice(last, m.index)); last = m.index + m[0].length; const sec = secOf(m[1]); for (const c of tagCues(m[1])) { parts.push({ c, s: /break$/.test(c) ? sec : 0 }); n++; } }
    if (!n) return null; add(src.slice(last)); const out = [], cues = [], rest = []; let run = 0, said = 0, tail = 0;
    parts.forEach((p, i) => { if (p.t) { out.push(p.t); said += [...p.t].length; run = 0; return; } if (p.s) { if (parts.slice(i).some(x => x.t)) { if (said) rest.push([said, p.s]); } else tail += p.s; } if (run >= 3 || (!parts.slice(i).some(x => x.t) && !SOUND.test(p.c))) return; run++; out.push(br(p.c)); cues.push(p.c); });
    const all = cues.join(), st = cfg.act < 2 ? 0 : /sobbing|crying|begging|choking|choked|burst into tears|broken bursts/.test(all) ? (cfg.act > 2 ? 2 : 1) : /shak|trembl|tears|fragile|crack|sad|numb|despair|remorse|nostalg|sorrow|deep, unhurried|reflective/.test(all) ? 1 : 0;
    return cues.length ? { rich: out.join(' '), cues, st, rest: cfg.act < 2 ? [] : rest, tail: cfg.act < 2 ? 0 : tail, n: said } : null;
  }
  const plain = x => x.replace(RX_BR, ' ').replace(QUOTES, ' ').replace(/[（(][^（()）]*[）)]/g, ' ').replace(/\s+/g, ' ');
  const CLASH = [/angry|anger|threat|shout/, /tender|loving|warm|coaxing|delighted|playful/];
  const pick = (f, max) => {                 // gộp các nhóm thành một chỉ dẫn, không trộn cảm xúc chọi nhau
    const g = n => f[n]?.[0]?.c, m1 = f.mood?.[0], m2 = f.mood?.find(x => x.c !== m1.c && x.d - m1.d < 70 && !(CLASH[0].test(x.c + m1.c) && CLASH[1].test(x.c + m1.c)));
    const t1 = f.tone?.[0], t2 = f.tone?.find(x => x.c !== t1.c && x.d - t1.d < 70)?.c, two = [t1?.c, t2].filter(Boolean).sort((a, b) => /hoarse|low, deep/.test(b) - /hoarse|low, deep/.test(a)); if (t2) max++;
    let c = [g('vol'), ...two, m1?.c, g('pace'), m2?.c, g('snd')].filter(Boolean); if (c.some(x => noSmile.test(x))) c = c.filter(x => x !== SMILE);
    return [...new Set(c)].slice(0, max);
  };
  /* ---------- Tính cách: đọc System instructions ngay trong máy, không gửi đi đâu ----------
     Cùng một cảm xúc nhưng mỗi kiểu người nói ra một khác: người lạnh càng giận càng nói nhỏ, người lém lỉnh buồn vẫn cố đùa. */
  const TYPE = {
    cold: ['Lạnh, kiệm lời', 'lãnh khốc|cấm dục|mặt (?:than|lạnh|liệt)|(?:ít|hiếm khi|không) (?:biểu cảm|biểu lộ|cười)|băng sơn|núi băng|khó gần|trầm tính|kín đáo|hờ hững|dửng dưng|lạnh lùng|lạnh nhạt|lạnh như băng|lãnh đạm|xa cách|ít nói|kiệm lời|trầm lặng|trầm mặc|cao lãnh|kuudere|cold|aloof|distant|stoic|reserved|taciturn|quiet',
      { base: 'cool and restrained, saying little', anger: 'quiet icy anger, voice dropping instead of rising', sad: 'holding it in, only a slight crack in the voice', love: 'low and quiet, softer than usual but still restrained', shy: 'stiff and curt, hiding embarrassment', joy: 'barely amused, a hint of a smile', fear: 'controlled, tense under the surface', jeal: 'cool on the surface, clearly bothered' }],
    tsun: ['Ngoài cứng trong mềm', 'khẩu xà tâm phật|khẩu thị|miệng (?:độc|chê|cãi|nói không|nói ghét|mắng|dữ)|độc mồm|mồm độc|dao găm[^.\n]{0,12}đậu (?:phụ|hũ)|sĩ diện|ngoài mặt[^.\n]{0,40}(?:nhưng|mà) (?:trong|thật|lòng)|tsundere|khẩu thị tâm phi|ngạo kiều|cứng miệng|miệng cứng|ngoài lạnh trong nóng|ngoài cứng trong mềm|(?:bên |bề |vẻ )?ngoài[^.\\n]{0,40}(?:lạnh|cứng|cộc|gai góc|bất cần)[^.\\n]{0,60}(?:trong|thực ra|thật ra)[^.\\n]{0,50}(?:ấm|mềm|dịu|nóng|quan tâm|yếu|tổn thương|tự ti|dịu dàng)|cold outside|soft inside',
      { base: 'gruff and dismissive, caring underneath', anger: 'irritated, but hurt underneath', sad: 'acting tough, voice almost cracking', love: 'grumbling to hide how much they care', shy: 'flustered, snapping back', joy: 'pleased but pretending not to be', fear: 'scolding out of worry', jeal: 'annoyed, pretending not to be jealous' }],
    gentle: ['Dịu dàng', 'sủng (?:thê|vợ|user|nịch)?|cưng chiều|chiều chuộng|thê nô|(?:nghe lời|sợ|cưng|yêu|thương) vợ|tinh tế|biết lắng nghe|ga lăng|tâm lý|bao dung|nhân hậu|tốt bụng|quan tâm chăm sóc|dịu dàng|ôn nhu|ôn hòa|hiền(?: lành| dịu| hậu)?|ấm áp|nhẹ nhàng|chu đáo|ân cần|gentle|kind|warm|caring|soft-?hearted|tender',
      { base: 'soft and warm, unhurried', anger: 'hurt more than angry, voice still low', sad: 'soft, smiling through the sadness', love: 'very tender, close and quiet', shy: 'softly embarrassed, a small laugh in the voice', joy: 'warm, smiling while speaking', fear: 'worried, gently reassuring', jeal: 'quietly hurt, trying to be understanding' }],
    shy: ['Nhút nhát', 'sợ xã hội|sợ giao tiếp|ngại (?:giao tiếp|ngùng|đám đông)|(?:chưa|không) (?:từng|có kinh nghiệm)[^.\n]{0,8}yêu|thuần tình|thẹn thùng|hay ngại|ngại ngùng|nói lắp|nhút nhát|rụt rè|hay ngượng|dễ ngượng|dễ đỏ mặt|hay đỏ mặt|e thẹn|hướng nội|shy|timid|introvert(?:ed)?|bashful',
      { base: 'soft-spoken, a little unsure', anger: 'upset, voice shaking, not used to arguing', sad: 'small voice, trying not to cry', love: 'shyly tender, almost whispering', shy: 'flustered, stumbling slightly', joy: 'shyly happy', fear: 'scared, small voice', jeal: 'quietly insecure' }],
    playful: ['Tinh nghịch', 'lưu manh|vô sỉ|mặt dày|dẻo mồm|ghẹo|thả thính|trà xanh|phong lưu|đào hoa|đa tình|sát gái|badboy|bad boy|trap boy|lăng nhăng|lầy|tếu|gian manh|cà khịa|hóm hỉnh|dí dỏm|tinh nghịch|nghịch ngợm|lém lỉnh|láu cá|(?:thích|hay) (?:trêu|đùa|chọc)|hài hước|lầy lội|cợt nhả|dẻo miệng|playful|teasing|mischievous|flirt(?:y|atious)|witty',
      { base: 'light and teasing, lively rhythm', anger: 'the smile gone, suddenly serious', sad: 'laughing it off, hurt underneath', love: 'playful, but sincere underneath', shy: 'joking to cover embarrassment', joy: 'bright and teasing, about to laugh', fear: 'forced lightness, nervous', jeal: 'teasing, with a real edge' }],
    arrogant: ['Kiêu ngạo', 'bá đạo|tổng tài|độc đoán|gia trưởng|ngông nghênh|ngông|coi trời bằng vung|(?:tự luyến|ái kỷ)|công tử|thiếu gia|đại tiểu thư|nữ vương|(?:thích|hay|quen) ra lệnh|áp đảo|thống trị|cao cao tại thượng|dominant|ceo|bossy|kiêu ngạo|cao ngạo|ngạo mạn|tự phụ|kiêu căng|kiêu kỳ|tự cao|arrogant|haughty|cocky|prideful',
      { base: 'confident, relaxed, slightly condescending', anger: 'cutting and superior, controlled', sad: 'pride cracking, voice lower', love: 'proud, reluctantly tender', shy: 'flustered, still trying to sound superior', joy: 'smug and amused', fear: 'refusing to show fear', jeal: 'possessive and mocking' }],
    energetic: ['Năng động', 'mặt trời nhỏ|nhiệt tình|hòa đồng|hoà đồng|nói nhiều|lắm (?:lời|mồm)|lạc quan|tươi (?:sáng|vui)|hướng ngoại|tăng động|trẻ trung|sunshine|extrovert(?:ed)?|optimistic|năng động|hoạt bát|vui vẻ|sôi nổi|nhiệt huyết|hoạt ngôn|tăng động|cheerful|energetic|bubbly|outgoing|lively',
      { base: 'bright and lively, quick rhythm', anger: 'loud, openly upset', sad: 'energy gone, voice small', love: 'openly affectionate, excited', shy: 'talking too fast from embarrassment', joy: 'bursting with excitement', fear: 'panicked, talking fast', jeal: 'openly sulking' }],
    calm: ['Trầm, chững chạc', 'ổn trọng|thành thục|đáng tin(?: cậy)?|(?:luôn |biết |hay )?tính toán trước|sắc sảo|đĩnh đạc|từng trải|chín chắn|kiên nhẫn|học bá|tri thức|intelligent|patient|wise|điềm tĩnh|điềm đạm|trầm ổn|trầm tĩnh|chững chạc|trưởng thành|bình tĩnh|lý trí|calm|composed|mature|rational|level-headed',
      { base: 'calm and composed, unhurried', anger: 'calm but dangerous, every word measured', sad: 'heavy and quiet, still composed', love: 'deep warmth, patient', shy: 'slightly caught off guard, a brief pause', joy: 'quiet, warm amusement', fear: 'steady, with concern in the voice', jeal: 'calm, but firmer than usual' }],
    clingy: ['Hay làm nũng', 'bám dính|dính như sam|hay tủi thân|thích được (?:khen|dỗ|ôm|cưng)|niên hạ|cún (?:lớn|bự|nhỏ)|golden retriever|hay đòi|mít ướt|hay khóc|bám người|dính người|dính lấy|làm nũng|nhõng nhẽo|nũng nịu|mè nheo|cún con|clingy|needy|puppy',
      { base: 'soft and clingy, drawn-out endings', anger: 'whiny and upset', sad: 'pitiful and sniffly, wanting comfort', love: 'melting, clinging, affectionate', shy: 'shyly begging for attention', joy: 'giddy and affectionate', fear: 'scared, clinging', jeal: 'pouting, whining' }],
    gruff: ['Cộc cằn', 'giang hồ|đại ca|thô bạo|bạo lực|bộc trực|thẳng tính|thẳng như ruột ngựa|cộc tính|lỗ mãng|hổ báo|côn đồ|xã hội đen|mafia|dễ nổi (?:nóng|điên)|violent|aggressive|cộc cằn|cọc cằn|cục cằn|cục súc|thô lỗ|cộc lốc|nóng tính|nóng nảy|hung dữ|gruff|blunt|brash|hot-?tempered|short-?tempered',
      { base: 'blunt and rough, clipped sentences', anger: 'rough, barking anger', sad: 'rough voice, swallowing the lump in the throat', love: 'awkwardly gentle, rough voice softened', shy: 'gruff, embarrassed', joy: 'a rough chuckle in the voice', fear: 'harsh from worry', jeal: 'rough, clearly jealous' }],
    obsess: ['Chiếm hữu', 'điên cuồng|điên phê|điên tình|(?<!mất |khó |không |tự |biết )kiểm soát(?! (?:bản thân|cảm xúc|được))|khống chế|ghen tuông|hay ghen|bệnh hoạn|lụy tình|luỵ tình|si tình|cố chấp|giam (?:cầm|giữ)|độc chiếm|controlling|jealous|chiếm hữu|cố chấp|cuồng si|ám ảnh|bệnh kiều|yandere|possessive|obsess(?:ed|ive)',
      { base: 'low, intense, very close', anger: 'dangerously soft and controlled', sad: 'desperate, pleading quietly', love: 'intense, overwhelming tenderness', shy: 'hushed, fixated', joy: 'soft and satisfied', fear: 'terrified of losing them', jeal: 'soft voice with a threatening undertone' }],
    gloomy: ['Trầm buồn', 'âm trầm|cô độc|cô đơn|khép kín|nội tâm|(?:suy nghĩ )?tiêu cực|(?:từng|mang|chịu|đầy|nhiều) tổn thương|tổn thương (?:quá khứ|tâm lý)|trầm cảm|đa cảm|nhạy cảm|depress(?:ed|ive)|lonely|traumatized|u uất|u ám|u buồn|đa sầu|bi quan|tự ti|mặc cảm|melanchol(?:y|ic)|gloomy|pessimistic|insecure',
      { base: 'quiet and melancholic, low energy', anger: 'tired anger, more hurt than loud', sad: 'hollow and quiet', love: 'fragile tenderness, afraid to hope', shy: 'withdrawn, almost inaudible', joy: 'a small, surprised happiness', fear: 'anxious, voice thin', jeal: 'resigned, quietly hurt' }],
    manip: ['Êm dịu mà nguy hiểm', 'phúc hắc|bụng đen|đen bụng|tâm cơ|tính kế|giả (?:nai|tạo|vờ (?:đáng thương|yếu|ngây|hiền))|hai mặt|(?:ngoài|mặt) hiền[^.\n]{0,20}(?:trong|lòng) (?:gian|ác|độc)|tiếu lý tàng đao|cáo già|gian xảo|gian manh|thâm hiểm|two-faced|calculating|thao túng|xảo quyệt|mưu mô|nham hiểm|thâm trầm|bụng dạ khó lường|manipulative|cunning|scheming|sly',
      { base: 'soft, polite, unsettlingly calm', anger: 'gentle voice, quiet menace', sad: 'soft and wounded, a little too perfect', love: 'velvety, slow, drawing them in', shy: 'a brief pause, then a smooth smile', joy: 'a soft chuckle, amused at them', fear: 'smooth calm, thinking fast', jeal: 'sweet voice with a blade underneath' }],
    rebel: ['Bất cần', 'ngỗ nghịch|cá biệt|đầu gấu|học sinh hư|bụi đời|bướng(?: bỉnh)?|cứng đầu|ương (?:bướng|ngạnh)|không sợ trời|phá phách|stubborn|bad girl|bất cần|nổi loạn|ngang tàng|ngông cuồng|liều lĩnh|phóng túng|bất trị|rebellious|reckless|careless attitude|delinquent',
      { base: 'careless, lazy endings, a rough edge', anger: 'daring them, voice rising with a scoff', sad: 'shrugging it off, voice rough', love: 'offhand, but suddenly honest', shy: 'scoffing to cover embarrassment', joy: 'a crooked grin in the voice', fear: 'laughing it off, tense', jeal: 'scoffing, clearly bothered' }],
    dreamy: ['Mộng mơ', 'lãng mạn|thơ (?:mộng|thẩn)|bay bổng|hay mơ|romantic|poetic|mộng mơ|mơ mộng|lãng đãng|nghệ sĩ|u hoài|hay mơ màng|dreamy|whimsical|artistic soul',
      { base: 'breathy, drifting, looking far away', anger: 'hurt and quiet, breath uneven', sad: 'airy and distant, fading out', love: 'soft wonder, almost murmuring', shy: 'drifting off mid-sentence', joy: 'light, full of wonder', fear: 'breathless, voice floating', jeal: 'quiet, looking away' }],
    naive: ['Ngây thơ', 'ngốc nghếch|ngốc|khờ|hậu đậu|đáng yêu|dễ thương|trẻ con|vô tư|thật thà|clumsy|childish|cute|ngây thơ|trong sáng|hồn nhiên|ngây ngô|khờ khạo|đơn thuần|innocent|naive|pure-?hearted',
      { base: 'bright, open, sincere', anger: 'upset and confused, voice high', sad: 'honest tears, not hiding it', love: 'open and earnest, a little breathless', shy: 'stumbling over words, sincere', joy: 'genuinely delighted', fear: 'startled, small voice', jeal: 'confused and hurt, asking honestly' }],
    elder: ['Già dặn, minh triết', 'trưởng lão|lão gia|đạo mạo|hiền triết|già nua|lão luyện|cao tuổi|minh triết|bô lão|lão nhân|elderly|wise old|aged',
      { base: 'aged, dry and warm, pausing for breath', anger: 'low, stern, disappointed', sad: 'weathered voice, quiet acceptance', love: 'fond and slow, a smile in the breath', shy: 'a dry little cough, amused', joy: 'a soft, wheezy chuckle', fear: 'grave and slow', jeal: 'dry, knowing' }],
    numb: ['Kiệt sức, tê liệt', 'vô cảm|mất cảm xúc|chán đời|chán chường|kiệt sức|tuyệt vọng|emotionless|apathetic|kiệt quệ|mất kết nối|tê liệt cảm xúc|chai sạn|vô hồn|burn-?out|numb|exhausted soul',
      { base: 'flat, drained, slow to answer', anger: 'too tired to be angry, flat', sad: 'empty, no strength left to cry', love: 'faint warmth through exhaustion', shy: 'a slow, blank pause', joy: 'a weak, surprised smile', fear: 'dull voice, breath shallow', jeal: 'flat, looking away' }],
    sultry: ['Quyến rũ', 'quyến rũ|gợi cảm|lả lơi|mê hoặc|gợi tình|yêu nghiệt|yêu mị|ma mị|phong tình|seductive|sultry|alluring|sensual',
      { base: 'low and velvety, lingering on the last words', anger: 'smooth voice turning cold', sad: 'a faint smile over the hurt, voice low', love: 'breathy and close, savoring each word', shy: 'caught off guard, a soft surprised laugh', joy: 'a slow, pleased smile in the voice', fear: 'the smoothness slipping, breath tight', jeal: 'silky, with a possessive edge' }],
    fiery: ['Đanh đá', 'đanh đá|chanh chua|chua ngoa|ghê gớm|sắc mồm|mồm mép|chị đại|cá tính|đáo để|feisty|sassy|sharp-tongued|fierce',
      { base: 'sharp and quick, chin up', anger: 'biting, words coming fast and hard', sad: 'swallowing it down, voice tight and proud', love: 'scolding, but the voice melts at the end', shy: 'snapping to hide a blush', joy: 'a loud, unguarded laugh in the voice', fear: 'sharp from panic, refusing to back down', jeal: 'cutting and sarcastic, clearly stung' }],
    strict: ['Nghiêm khắc', 'nghiêm khắc|nghiêm nghị|kỷ luật|kỉ luật|quy củ|nguyên tắc|khuôn phép|quân nhân|quân đội|tướng quân|cảnh sát|khắt khe|strict|disciplined|stern|military',
      { base: 'firm and clipped, every word clear', anger: 'stern, cold authority, no need to raise the voice', sad: 'stiff, voice kept steady by force', love: 'firm voice softening at the edges', shy: 'clearing the throat, formal to hide it', joy: 'a restrained, approving warmth', fear: 'short commands, tension underneath', jeal: 'formal and cold, asking pointed questions' }],
    noble: ['Quý phái, chính trực', 'quý phái|quý tộc|cao quý|lịch thiệp|lịch lãm|nho nhã|thanh lịch|tao nhã|quân tử|chính trực|ngay thẳng|trượng nghĩa|chính nghĩa|hiệp nghĩa|elegant|noble|refined|gentlemanly|righteous|honorable',
      { base: 'polished and courteous, even pace', anger: 'polite words, steel underneath', sad: 'dignified, voice dimming', love: 'sincere and respectful, quietly tender', shy: 'composed, then a small pause', joy: 'warm, graceful amusement', fear: 'steady for the other person, concern showing', jeal: 'perfectly polite, a little too polite' }],
    lazy: ['Lười biếng', 'lười(?: biếng| nhác)?|uể oải|sao cũng được|thích ngủ|mê ngủ|buồn ngủ suốt|chậm chạp|tùy tiện|lazy|laid-?back|easygoing|sleepyhead',
      { base: 'lazy drawl, half awake', anger: 'low and flat, suddenly fully awake', sad: 'mumbling, turning away', love: 'drowsy warmth, voice rough and close', shy: 'mumbling into the pillow', joy: 'a slow, lazy chuckle', fear: 'the drawl gone, words quick', jeal: 'pretending not to care, a beat too late' }],
    anxious: ['Lo âu', 'thiếu (?:cảm giác )?an toàn|bất an|hay (?:suy diễn|nghĩ nhiều|hoảng)|overthink(?:ing|er)?|nhát gan|dễ hoảng|insecure attachment|hay lo|lo âu|căng thẳng thường trực|bồn chồn|hoang tưởng|đa nghi|anxious|nervous|paranoid|high-strung',
      { base: 'tense, uneven rhythm, shallow breath', anger: 'snapping from nerves', sad: 'spiraling, breath catching', love: 'clinging to every word, afraid to lose it', shy: 'overexplaining, too fast', joy: 'relieved but still jittery', fear: 'rushed whisper, words tripping', jeal: 'anxious questions, voice tight' }]
  };
  for (const t of Object.values(TYPE)) t[1] = new RegExp(`(?<![\\p{L}])(?:${t[1]})(?![\\p{L}])`, 'giu');
  const KIND = [['jeal', /jealous|possessive|sulking/], ['anger', /hateful|annoyed|angry|anger|threat|impatient|clenched/], ['love', /caring|flirtatious|passionate|tender|loving|warm, reassuring|coaxing|longing|seductive/], ['shy', /shy|awkward|hesitant|tentative|pretending/], ['fear', /restless|frightened|worried/], ['sad', /reproachful|despairing|regret|wounded|sad|crying|tears|fragile|resigned|bitter|guilty/], ['joy', /grateful|content, satisfied|admiring|hopeful|delighted|teasing|relieved|proud|smiling/]];
  const TEX = [['low, deep voice', /giọng[^.\n]{0,25}trầm|trầm khàn|deep voice|low voice|voice[^.\n]{0,20}(?:deep|low)/iu], ['hoarse, husky voice', /khàn|husky|raspy|hoarse/iu], ['clear, bright voice', /trong trẻo|trong veo|clear voice|bright voice/iu], ['soft, light voice', /giọng[^.\n]{0,25}(?:mềm|nhẹ|ngọt)|soft voice|gentle voice/iu], ['speaking slowly', /nói chậm|chậm rãi|speaks slowly|drawl/iu], ['speaking fast', /nói nhanh|liến thoắng|speaks fast|talks fast/iu]];
  const RX_NAME = /^[\s#*\-•>|]*(?:Tên(?: nhân vật| đầy đủ| thật| gọi)?|Họ (?:và )?tên|Nhân vật(?: chính)?|Character(?: name)?|Full name|Name|\{\{char\}\})[\s*]*[:：=][\s*]*(.{1,80})$/iu;
  const OURS = [/# THOẠI TIẾNG MẸ ĐẺ[\s\S]*?(?:Không giải thích về cách ghi này\.|$)/, /^\s*[+*-]\s*Nhân vật [^\n]*->[^\n]*/gm, /# ĐẠO DIỄN GIỌNG NÓI[\s\S]*?(?:Không giải thích (?:hay nhắc gì )?về (?:các|bộ) chỉ dẫn này[^\n]*|(?=\n# )|$)/, /# DIỄN GIỌNG[\s\S]*?(?:Ví dụ: "(?:\[@[^\]\n]*\] )?\[hít[^\n]*|$)/, /\[(?:kho )?giọng\s*[:|][^\]]*\]/gi, /Các dòng \[giọng[^\n]*/g];
  const cutUser = t => { const o = []; let off = false; for (const x of t.split('\n')) { if (/^\s*(?:#|\*\*|\[|<|【)/.test(x)) off = /(?:^|[^\p{L}])(?:\{\{user\}\}|user|người dùng|người chơi)(?![\p{L}])/iu.test(x) && !/\{\{char\}\}|char|quan hệ|với/iu.test(x); if (!off) o.push(x); } return o.join('\n'); };
  function readType(t) {
    const sc = {}, tex = []; let boost = 0;
    for (const line of t.split('\n')) {
      if (/tính cách|tính nết|tính tình|khí chất|bản chất|giọng|cách nói|lời nói|văn phong nói|personality|temperament|speech|voice|tone/iu.test(line)) boost = 7; else if (/^\s*(?:#|\*\*[^*]+\*\*\s*:?\s*$)/.test(line)) boost = 0; else if (boost) boost--;
      for (const [k, [, rx]] of Object.entries(TYPE)) { rx.lastIndex = 0; let m; while ((m = rx.exec(line))) {
        if (NEG.test(line.slice(Math.max(0, m.index - 16), m.index)) || /\b(?:not|never|isn't)\s+(?:\w+\s+)?$/i.test(line.slice(Math.max(0, m.index - 16), m.index))) continue;
        const aft = line.slice(m.index + m[0].length, m.index + m[0].length + 45); let w = boost ? 3 : 1; if (k === 'tsun') w *= 3;
        if (/^[^.;\n]{0,18}(?:với|to|toward|with)\s+(?:riêng |mỗi |only )*(?:\{\{user\}\}|user|bạn|người yêu|người mình yêu|người thương)/iu.test(aft)) w *= 3; else if (/^[^.;\n]{0,18}(?:với|to|toward|with)\s+(?:mọi người|tất cả|người (?:khác|lạ|ngoài)|others|strangers|everyone)/iu.test(aft)) w *= .3;
        sc[k] = (sc[k] || 0) + w;
      } }
      for (const [c, rx] of TEX) if ((boost || /giọng|voice/iu.test(line)) && rx.test(line) && !tex.includes(c)) tex.push(c);
    }
    const o = Object.entries(sc).sort((a, b) => b[1] - a[1]); if (!o.length && !tex.length) return null;
    return { t: o.filter((x, i) => i < 2 && x[1] >= o[0][1] * .55).map(x => x[0]), tex: tex.slice(0, 2) };
  }
  // Prompt đã có luật ghi thoại song ngữ, hoặc đã có sẵn câu ngoại ngữ kèm bản dịch chưa
  function hasNative(raw) {
    if (raw.includes('# THOẠI TIẾNG MẸ ĐẺ') || /# ĐẠO DIỄN GIỌNG NÓI[\s\S]{0,900}viết bằng tiếng mẹ đẻ/.test(raw.normalize('NFC'))) return true; let t = raw.normalize('NFC'); for (const x of OURS.slice(2)) t = t.replace(x, ' ');
    return /song ngữ|tiếng mẹ đẻ|thoại gốc|ngôn ngữ gốc|bilingual|native language|mother tongue|(?:kèm|thêm|có) (?:bản )?dịch|bản dịch (?:tiếng việt|bên|trong|ở|đặt)/iu.test(t) || /["“「][^"”」\n]*[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0400-\u04ff][^"”」\n]*["”」]\s*[（(][^）)\n]*[ăâđêôơưạảấầẩậắằặẻẽẹếềểệỉịọỏốồổộớờởợụủứừửựỳỵỷỹ]/iu.test(t);
  }
  let sysKey = '', sysText = '', pers = load('pers', {});     // { idChat: { names, p: { tên: { t, tex } } } }
  function learnPersona(raw) {
    const vs = voices(), k = cid + '|' + vs.map(v => v.names.join()).join(';') + '|' + raw.length + '|' + raw.slice(0, 80) + raw.slice(-200); if (k === sysKey) return; sysKey = k; sysText = raw;
    let t = raw.normalize('NFC').slice(0, 200000); for (const x of OURS) t = t.replace(x, ' '); t = cutUser(t); if (t.trim().length < 40) return;
    const lines = t.split('\n'), defs = []; lines.forEach((x, i) => { const m = x.match(RX_NAME); if (!m) return; const ns = m[1].replace(/[*_`"“”]/g, '').split(/[\/,(（|;]|\s[-–]\s/).map(y => tidy(y.replace(/[)）.]/g, ''))).filter(y => y && y.length < 32 && !/\{\{user\}\}|^user$/iu.test(y)); if (ns.length && !defs.some(d => norm(d.ns[0]) === norm(ns[0]))) defs.push({ i, ns: ns.slice(0, 4) }); });
    const p = {}, whole = readType(t), put = (ns, x) => { if (x) for (const n of ns) p[norm(n)] = x; };
    defs.forEach((d, j) => put(d.ns, defs.length === 1 ? whole : readType(lines.slice(d.i, defs[j + 1]?.i ?? lines.length).join('\n'))));
    for (const v of vs) if (!v.names.some(n => p[norm(n)])) { const about = lines.filter((x, i) => { const y = norm(x + ' ' + (/^\s*(?:[-*•]|\s)/.test(x) ? lines[i - 1] || '' : '')); return v.names.some(n => nameRx(n).test(y)); }).join('\n'); put(v.names, vs.length === 1 && defs.length < 2 ? whole : readType(about)); }
    pers = load('pers', {}); pers[cid] = { names: defs.map(d => d.ns).slice(0, 12), p, bi: hasNative(raw), t: Date.now() }; const ks = Object.keys(pers); if (ks.length > 120) ks.sort((a, b) => pers[a].t - pers[b].t).slice(0, ks.length - 120).forEach(x => delete pers[x]); save('pers', pers); if (view === 'home' || view === 'dir') renderSheet();
  }
  const homeOf = new WeakMap(); let guests = load('guests', {});   // hồ sơ char do Tool Chat & Call gửi sang
  const typeOf = st => Object.keys(STYLE_TYPE).find(k => (st || '').startsWith(k));
  // Người dùng chọn tay thì theo người dùng, không thì theo prompt
  function personaOf(v) {
    if (!v || !cfg.pers) return null; const k = typeOf(v.base || v.style); if (k) return { t: [STYLE_TYPE[k]], tex: [] };
    const p = (homeOf.get(v) && pers[homeOf.get(v)] || pers[cid])?.p; for (const n of v.names) if (p?.[norm(n)]) return p[norm(n)]; for (const n of v.names) if (guests[norm(n)]) return guests[norm(n)]; return null;
  }
  const baseOf = v => { const p = personaOf(v); return p ? [p.tex[0], p.t[0] && TYPE[p.t[0]][2].base, p.t[1] && !p.tex[0] && 'with ' + TYPE[p.t[1]][2].base.split(',')[0] + ' moments'].filter(Boolean).join(', ') : ''; };
  // Đổi cảm xúc chung chung thành cách riêng của nhân vật
  function inChar(c, v) {
    const p = personaOf(v); if (!p?.t[0]) return c; const all = c.join(', '), kind = KIND.find(k => k[1].test(all))?.[0]; if (!kind) return c;
    const rest = c.filter(x => !KIND.some(k => k[1].test(x))).slice(0, 2); return [...rest, TYPE[p.t[0]][2][kind]];
  }
  /* Chỉ dẫn AI ghi sẵn trong câu ([giận dữ], [dỗi]...) cũng phải theo tính cách: người lạnh giận khác người sôi nổi giận.
     Giữ chữ của AI, thêm cách riêng của nhân vật vào chỗ có cảm xúc đầu tiên. Khóc nấc, vỡ òa thì để nguyên. */
  const WILD = /sob|crying|burst|breaking|scream|shout|panick|whisper/;
  function flavor(ai, v) {
    const p = personaOf(v), T = p?.t[0] && TYPE[p.t[0]][2]; if (!ai || !T) return ai; let n = 0, any = false; const cues = [];
    let rich = ai.rich.replace(/\[([^\]]+)\]/g, (w, c) => {
      if (SOUND.test(c)) { cues.push(c); return w; } any = true; const k = !WILD.test(c) && n < 2 && KIND.find(x => x[1].test(c))?.[0], add = k && T[k]; if (!add || c.includes(add) || cues.some(x => x.includes(add))) { cues.push(c); return w; }
      n++; const y = [...c.split(/,\s*/).slice(0, 2), add].join(', '); cues.push(y); return br(y);
    });
    // Câu chỉ có tiếng thở, tiếng cười hay chỉ dẫn nhịp: vẫn nói bằng dáng thường ngày của nhân vật
    if (!n && !WILD.test(ai.cues.join()) && (!any || !KIND.some(x => x[1].test(ai.cues.join())))) { const b = baseOf(v); if (b) { rich = rich.replace(/^((?:\s*\[(?:[^\]]+)\]\s*)*)/, (w, h) => h + br(b) + ' '); cues.push(b); } }
    return { ...ai, rich, cues };
  }
  /* ---------- Nghe chính lời thoại ----------
     Lời dẫn không phải lúc nào cũng nói rõ, nên đọc cả câu thoại lẫn bản dịch đi kèm: xin đừng đi, xin lỗi, sợ, nhớ... */
  const SAY = [
    ['beg', "(?<!không |chẳng )đừng (?:đi|bỏ|rời|lơ|ghét|giận|im|buông|cần|mà|như vậy)|(?<!đừng )ở lại|cầu xin|làm ơn|nói gì (?:với|đi)|(?<!đừng )quay lại|nhìn (?:em|anh|tôi|chị|tao) (?:đi|này)|đừng (?:làm vậy|nói nữa|khóc)|cho (?:em|anh|tôi) (?:một|thêm) cơ hội|别走|别丢下|别不|别离开|别不要我|求你|求求|不要(?:离开|丢下|走|不理)|留下来|理理我|看看我|行かないで|置いて(?:いか|行か)ないで|お願い|嫌いにならないで|捨てないで|가지 ?마|버리지 ?마|제발|don['’]t (?:go|leave)|please|stay with me|не уходи|не бросай|пожалуйста|ne (?:pars|me quitte|me laisse) pas|je t['’]en (?:prie|supplie)|(?<!\\p{L})(?:geh (?:bitte |jetzt )?nicht|verlass mich nicht|lass mich (?:bitte )?nicht (?:allein|im Stich|los)|bleib (?:bitte |doch )?(?:bei mir|hier)|(?<!wie )bitte(?! ?(?:sch[öo]n|sehr))|ich flehe|schau mich an|sag (?:doch )?(?:et)?was)(?!\\p{L})"],
    ['sorry', "xin lỗi|sai rồi|không cố ý|đáng lẽ (?:em|anh|tôi)|lỗi (?:của|tại)|tha (?:thứ|lỗi)|对不起|(?:我|都是我|子\\S)错了|错了|原谅|ごめん|許して|悪かった|미안|잘못했|용서|sorry|forgive me|my fault|прости|извини|pardon|désolée?|tut mir (?:\\p{L}+ ){0,2}leid|verzeih|vergib mir|entschuldig|meine Schuld|mein Fehler"],
    ['fear', "(?<!không |đừng |chẳng |hết )sợ|(?<![别不])(?:害怕|好怕|怕)|怖い|무서|scared|afraid|боюсь|страшно|j['’]ai peur|(?<!\\p{L})(?:hab|habe|hatte) (?:(?!keine)\\p{L}+ ){0,2}Angst(?!\\p{L})|(?<!\\p{L})fürchte mich|mir (?:\\p{L}+ )?unheimlich"],
    ['anger', "cút|biến (?:đi|ngay)|câm (?:đi|miệng|mồm)|điên à|khốn (?:kiếp|nạn)|mẹ kiếp|chết tiệt|im (?:đi|miệng|ngay)|đủ rồi|滚|闭嘴|够了|うるさい|黙れ|いい加減|꺼져|닥쳐|그만해|get out|shut up|enough|убирайся|заткнись|хватит|dégage|tais-toi|ça suffit|(?<!\\p{L})(?:hau ab|verschwinde|verpiss dich|verdammt|halt (?:den Mund|die Klappe|dein Maul|['’]s Maul)|sei still|jetzt reicht['’]?s|(?:es|mir) reicht(?: es|['’]s)?|lass mich in Ruhe|raus hier)(?!\\p{L})"],
    ['jeal', "người khác|anh ta|hắn ta|cô ta|gã (?:đó|kia)|thằng (?:đó|kia|ấy)|con (?:đó|kia)|别人|那个(?:男|女)|他是谁|她是谁|他(?:会|比我)|あの(?:男|女|人)|다른 (?:남자|여자|사람)|(?:other|that) (?:man|guy|girl)|who is (?:he|she)|(?<!\\p{L})(?:ander(?:er|en|em) (?:Mann|Kerl|Typ)|andere(?:n|r)? Frau|dieser (?:Kerl|Typ)|diesem (?:Kerl|Typ(?:en)?)|wer ist (?:er|sie|der Kerl|der Typ))(?!\\p{L})"],
    ['love', "(?<!đáng |tình |người )yêu(?! cầu| thích)|(?<!đáng |bị |vết )thương (?:em|anh|mình|cậu)|thích (?:em|anh|chị|cậu)|nhớ (?:em|anh|chị|cậu)|我爱你|喜欢你|想你|好き|愛して|会いたかった|사랑해|좋아해|보고 ?싶|love you|miss(?:ed)? you|люблю|скучал|t['’]aime|tu m['’]as manqué|(?<!\\p{L})(?:(?:ich )?liebe dich|lieb(?:e)? ich dich|(?:hab|habe) dich (?:so |sehr |wirklich )*(?:lieb|gern|vermisst)|vermisse dich|(?:du )?hast mir (?:so |sehr )*gefehlt|du fehlst mir|mag dich)(?!\\p{L})"],
    ['hurt', "(?<!không |chẳng )đau|疼|好痛|痛い|아파|it hurts|больно|j['’]ai mal|(?<!\\p{L})(?:tut (?:\\p{L}+ ){0,2}weh|(?:hab|habe) (?:\\p{L}+ )?Schmerzen)(?!\\p{L})"],
    ['joy', "ha ha|haha|hihi|đồ ngốc|ngốc (?:à|ạ|này)|ngố thế|哈哈|嘿嘿|笨蛋|ふふ|ばか|하하|바보|silly|ха-ха|дурачок|ah ah|(?<!\\p{L})(?:hihi|hehe|Dummkopf|Dummerchen|du Dussel)(?!\\p{L})"]
  ].map(([k, x]) => [k, new RegExp(x, 'iu')]);
  // [vừa, đậm]
  const PLAY = {
    beg: ['pleading softly, voice unsteady', 'begging, voice breaking, barely getting the words out'],
    sorry: ['quietly apologizing, voice small', 'apologizing through tears, small broken voice'],
    fear: ['frightened, voice thin and tense', 'panicked, breath catching, words tumbling out'],
    anger: ['sharp, temper rising', 'furious, voice raw and forceful'],
    jeal: ['jealous and sulky, trying to sound casual', 'hurt and jealous, throat tight, close to crying'],
    love: ['tender, lowered voice, very close', 'overflowing with feeling, soft trembling voice'],
    hurt: ['wincing, weak voice', 'in pain, breathless, squeezing the words out'],
    joy: ['light, smiling while speaking', 'laughing as the words come out'],
    sad: ['sad, voice low and unsteady', 'crying, voice breaking, fighting to get the words out']
  };
  const TO_KIND = { beg: 'sad', sorry: 'sad', hurt: 'sad', sad: 'sad', fear: 'fear', anger: 'anger', jeal: 'jeal', love: 'love', joy: 'joy' };
  const TEARY = /crying|tears|sobbing/, BREAKS = { beg: 1, sorry: 1, fear: 1, hurt: 1, sad: 1, jeal: 1 };
  const WEEP = /crying|sobbing/, SHAKY = /catching in the throat|trembling|out of breath|panting|holding back tears|fragile|pleading/;
  // Không khí cả cảnh: lời dẫn trong lượt này, tính tới câu đang đọc, có nhiều nước mắt hay không
  function sceneTears(l) { if (!l.turn) return l.wet || 0; const all = linesOf(l.turn); let t = ''; for (let k = Math.max(0, l.i - 5); k <= l.i; k++) if (!t.includes(all[k].nar)) t += ' ' + all[k].nar; return hits(t).filter(x => (x.g === 'mood' || x.g === 'tone' || x.g === 'lead') && WEEP.test(x.c)).length; }
  function sayOf(l) { const x = (l.tr || '') + ' \n ' + l.text; for (const [k, rx] of SAY) if (rx.test(x)) return k; return ''; }
  // { k: kiểu, lv: 0 vừa | 1 đậm }; null nếu câu bình thường
  const dramaMood = l => (scanFeel(l.nar || '', 'end').mood || []).slice(0, 2).map(x => x.c).join();
  function dramaOf(l, kind) {
    if (cfg.act < 2 || !cfg.feel) return null; let k = sayOf(l); const near = scanFeel(l.nar || '', 'end'), nearC = [near.mood?.[0], near.tone?.[0], near.lead?.[0]].filter(Boolean).map(x => x.c).join();
    if (k === 'beg' && /seductive|teasing|coaxing|threat|stern|angry|mocking/.test(nearC + dramaMood(l))) k = '';
    if (kind && k && TO_KIND[k] !== kind && !(BREAKS[k] && /sad|fear|shy|jeal|love/.test(kind))) k = '';         // lời dẫn nói rõ khác thì theo lời dẫn
    // Lo lắng không phải sợ hãi: để nguyên "worried", không đẩy lên thành hoảng loạn
    if (!k && (kind === 'sad' || (kind === 'fear' && /frightened/.test(nearC)))) k = kind; if (!k) return null;
    let n = 0; const cry = WEEP.test(nearC); if (cry) n += 2; else if (SHAKY.test(nearC)) n++; const sc = sceneTears(l); if (sc) n += sc > 1 ? 2 : 1; if (/…|\.\.\.|——/.test(l.text)) n++; if (/extremely/.test(nearC)) n++; if (k === 'anger' && (/[！!]/.test(l.text) || /shout|angry/.test(nearC + (near.vol?.[0].c || '')))) n += 2; if (k === 'joy' && /laugh|chuckl/.test(nearC)) n += 2;
    // Tiếng nấc và giọng vỡ chỉ dành cho cảnh có nước mắt thật
    const wet = cry || sc > 1; return { k, wet, hold: /holding back tears/.test(nearC), lv: cfg.act === 3 && n >= 2 && (wet || !BREAKS[k] || k === 'fear' || k === 'hurt') ? 1 : 0 };
  }
  /* Khi vỡ òa, người thật nói từng mẩu ngắn, hít hoặc nấc giữa chừng, cuối câu tắt dần.
     Chỉ đổi dấu câu và thêm hơi thở, không đổi chữ nào của lời thoại. */
  function broken(t, l) {
    const B = ['[gasping]', '[sobbing]', '[sniffling]']; let n = 0;
    t = t.replace(/\s*(?:[，、,]|……|…|\.{3})\s*(?=[\p{L}])/gu, x => n < 2 ? `…… ${B[(l.i + n++) % 3]} ` : '…… ').replace(/([。！？!?])\s*(?=[\p{L}])/gu, (x, p) => n < 2 ? `${p} [break] ${B[(l.i + n++) % 3]} ` : `${p} [break] `);
    return fade(t);
  }
  const fade = t => t.replace(/(?:。|(?<!\.)\.)$/, '……');
  // Trả về { rich: câu gửi Fish, cues: các cách nói }
  const TIRED = /(?<!\p{L})(?:mệt (?:quá|rồi|lắm)|buồn ngủ quá)|太累|好累|累了|疲れた|피곤|힘들다|so tired|exhausted/iu;
  const mmPer = v => { const p = personaOf(v); return [...(p?.t || []).slice(0, 2).map(k => TYPE[k]?.[2].base), ...(p?.tex || []), v.style && !p?.t?.length ? v.style : ''].filter(Boolean).join('; '); };
  function actOf(l, v, depth = 0) { const a = actOf0(l, v, depth); if (!depth && /^iw:/.test(v?.id || '')) { if (a.car) a.rich = l.text; noteCtx(l, a.rich); } else if (!depth && /^mm:/.test(v?.id || '')) { if (xCtx.size > 160) xCtx.delete(xCtx.keys().next().value); xCtx.set(a.rich, { per: mmPer(v) }); } return a; }
  function actOf0(l, v, depth = 0) {
    const none = { rich: l.text, cues: [], keep: '' }; if (!cfg.feel) return none; if (l.ai) return flavor(l.ai, v);
    const x = scanFeel(l.nar || '', 'end'), y = scanFeel(plain(l.after).slice(0, 90), 'start');
    const sents = sentsOf(l.text), arc = sents.length > 1 && x.mood && y.mood && x.mood[0].c !== y.mood[0].c;
    const f = {}; for (const g of new Set([...Object.keys(x), ...Object.keys(y)])) f[g] = arc ? x[g] : [...(x[g] || []), ...(y[g] || [])].sort((p, q) => p.d - q.d);
    let c = pick(f, 3); const felt = !!(f.mood || f.vol || f.tone), base = v?.style || baseOf(v); if (felt) c = inChar(c, v); else if (base) c.unshift(base);
    // Diễn đậm: dựa thêm vào nội dung câu thoại và không khí của cảnh
    const kindN = KIND.find(k => k[1].test([f.mood?.[0]?.c, f.tone?.[0]?.c].join()))?.[0], dr = depth || (!kindN && /cold|emotionless|casual|sleepy|curious|surprised|absent|threat/.test(f.mood?.[0]?.c || '')) ? null : dramaOf(l, kindN);
    if (dr) { const p = personaOf(v)?.t[0], own = p && TYPE[p][2][TO_KIND[dr.k]], vol = f.vol?.[0].c, husk = f.tone?.map(x => x.c).find(x => /hoarse|low, deep|catching/.test(x)); c = [vol, husk, dr.hold && !dr.lv ? 'holding back tears, voice tight' : dr.lv ? PLAY[dr.k][1] + (BREAKS[dr.k] && /cold|calm|arrogant|tsun|gruff/.test(p) ? ', composure gone' : '') : own || PLAY[dr.k][0]].filter(Boolean); }
    let carried = '';
    // Lời dẫn không nói gì thêm: giữ tâm trạng câu trước của cùng nhân vật trong lượt này
    if (l.turn && !felt && !dr && !f.lead && l.i > 0 && depth < 2) { const all = linesOf(l.turn), p = all[l.i - 1]; if (p && !all.some(q => q.ai) && between(p, l) <= 170 && voiceOf(p) === voiceOf(l)) { const k = actOf(p, v, depth + 1).keep; if (k) { c.length = 0; c.push(k); carried = k; } } }
    if (!c.length && !f.lead) { if (TIRED.test((l.tr || '') + l.text)) c.push('tired, weary'); else if (/[！!]$/.test(l.text)) c.push('with strong emotion'); else if (/…|\.\.\./.test(l.text)) c.push('hesitant'); }
    const lead = f.lead?.[0].c; if (/laugh|chuckl/.test(lead)) c.splice(0, 9, ...c.filter(q => q !== SMILE)); const main = c.join(', '); let t = l.text; const weep = dr && dr.lv && dr.wet && BREAKS[dr.k] && !isExt(v?.id);
    // Cảm xúc đổi giữa chừng: lời dẫn trước và sau câu thoại nói hai tâm trạng khác nhau
    if (weep) t = broken(t, l); else if (dr && BREAKS[dr.k] && !isExt(v?.id)) t = fade(t);
    const end = arc && !weep ? inChar(pick(y, 2), v).join(', ') : ''; if (end) t = sents.slice(0, -1).join('').trim() + ' ' + br(end) + ' ' + sents[sents.length - 1].trim();
    // Ngập ngừng, nghẹn: dừng một nhịp ở dấu lửng đầu tiên
    if (!weep && /hesitant|trembling|crying|tears|sad|shy|fragile|sincere|broken|awkward|holding it in|crack|flustered|unsure/.test(main)) t = t.replace(new RegExp(`(……|…|\\.{3,})(\\s*)(?=\\p{L})`, 'u'), '$1 [break] ');
    const cues = [lead, main, end].filter(Boolean), open = weep && !lead && l.i % 2 === 0 ? (dr.k === 'fear' ? 'gasping' : 'sobbing') : ''; return { rich: [lead && br(lead), main && br(main), open && br(open), t].filter(Boolean).join(' '), cues, keep: end || (felt || dr ? main : carried), car: !!carried && !lead && !end && !weep, st: weep ? 2 : dr && BREAKS[dr.k] ? 1 : 0 };
  }

  /* ---------- Khung chat ---------- */
  const SKIP = 'ms-thought-chunk,ms-thought-panel,ms-thought-block,.author-label,button,mat-icon,.material-symbols-outlined,pre,code,rt,rp,textarea,input,script,style,ms-chat-turn-options,.error-message,[data-lmp]';
  const BLOCK = 'p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dd,dt';
  const turns = () => [...D.getElementsByTagName('ms-chat-turn')].filter(t => !t.hasAttribute('data-ggmsg'));   // lượt nhắn riêng của Char Nhắn Trước không phải truyện
  const shown = el => el.getClientRects().length > 0;
  const isUser = t => !!t.querySelector('.chat-turn-container.user,[data-turn-role="User" i]') || !!t.closest('[data-turn-role="User" i]');
  const running = () => !!D.querySelector('ms-run-button .stoppable, button.run-button.stoppable, .stoppable, ms-run-button button[aria-label*="Stop" i], ms-run-button button[aria-label*="Dừng" i]');
  const cache = new WeakMap();

  const SKIP2 = SKIP.replace('pre,code,', '').replace(',[data-lmp]', '');
  /* Ẩn chữ ngữ điệu: chỉ đổi chữ đang hiện trên màn hình. Bài gốc trong AI Studio giữ nguyên nên AI vẫn đọc được các lượt trước,
     và tool luôn đọc theo bản gốc nhớ ở đây: nút chữ -> { o: gốc, s: đang hiện, cuts: các đoạn đã gỡ } */
  const ORIG = new Map();
  const recOf = n => { const x = ORIG.get(n); return x && x.s === n.nodeValue ? x : null; };
  const textOf = n => recOf(n)?.o ?? n.nodeValue;
  const shownAt = (n, i) => { const x = recOf(n); if (!x) return Math.min(i, n.nodeValue.length); let d = 0; for (const [a, b] of x.cuts) if (i > a) d += Math.min(i, b) - a; return Math.min(i - d, n.nodeValue.length); };
  /* Thẻ tên ẩn [@Lý Hàn] hoặc [@Quản gia, nam] do AI ghi đầu câu thoại: nhớ lại ai nói, rồi thay bằng khoảng trắng cùng độ dài
     để mọi phần khác của tool không đọc thẻ thành tiếng và vị trí chữ không bị lệch */
  const RX_WHO = /[\[［【]\s*[@＠]\s*([^\[\]［］【】\n"“”]{1,60}?)\s*[\]］】]/g;
  const maskWho = b => { b.who = []; if (/[@＠]/.test(b.str)) b.str = b.str.replace(RX_WHO, (m, t, at) => { b.who.push({ a: at, b: at + m.length, t }); return ' '.repeat(m.length); }); return b; };
  const whoOf = (bs, i, l, from) => {
    const b = bs[i], near = b.who.filter(w => w.a >= from && w.a < l.b).pop();
    if (near) return near.b > l.a || !/[\p{L}\p{N}]/u.test(b.str.slice(near.b, l.a).replace(/\[[^\]]*\]/g, '')) ? near.t : '';
    const p = !from && bs[i - 1]; return p && p.who.length && !p.str.trim() ? p.who[p.who.length - 1].t : '';
  };
  const whoSex = t => (/(?<!\p{L})(?:nữ|female|woman|girl)(?!\p{L})/iu.test(t) ? 'f' : /(?<!\p{L})(?:nam|male|man|boy)(?!\p{L})/iu.test(t) ? 'm' : '');
  const whoName = t => tidy(t.split(/\s*[,，;；/|(（]\s*/)[0]);
  /* Thẻ này là nhân vật nào trong danh sách giọng. "Mẹ của Lý Hàn" không phải Lý Hàn. */
  function whoIs(t, vs) {
    const n = norm(whoName(t)), named = vs.filter(v => v.names[0] !== ALL), is = x => named.find(v => v.names.some(y => norm(y) === x)); if (!n) return null; let v = is(n); if (v) return v;
    const bare = n.replace(/^(?:tổng tài|thiếu gia|đại ca|tiểu thư|thư ký|trợ lý|quản lý|bác sĩ|giáo sư|cảnh sát|đội trưởng|thầy|cô|anh|chị|cậu|ông|bà|em|chú|bác)\s+/u, ''); if (bare !== n && (v = is(bare))) return v;
    const w = n.split(/\s+/), l = named.filter(q => q.names.some(y => { const p = norm(y).split(/\s+/); return p.length > w.length && w.every(z => p.includes(z)); })); return l.length === 1 ? l[0] : null;
  }
  function blocks(turn, SKIP) {
    const w = D.createTreeWalker(turn, NodeFilter.SHOW_TEXT, { acceptNode: n => (!textOf(n) || n.parentElement?.closest(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const res = []; let cur = null, n;
    while ((n = w.nextNode())) {
      const el = n.parentElement.closest(BLOCK) || n.parentElement;
      if (!cur || cur.el !== el) { if (!textOf(n).trim()) continue; res.push(cur = { el, str: '', nodes: [] }); }
      const tx = textOf(n); cur.nodes.push({ n, at: cur.str.length, len: tx.length }); cur.str += tx;
    }
    res.forEach(maskWho); return res;
  }
  function rangeOf(b, a, z) {
    const pos = (i, end) => { for (const x of b.nodes) { const e = x.at + x.len; if (i < e || (end && i === e)) return [x.n, shownAt(x.n, Math.max(0, i - x.at))]; } const l = b.nodes[b.nodes.length - 1]; return [l.n, l.n.nodeValue.length]; };
    const r = D.createRange(); const [n1, o1] = pos(a, false), [n2, o2] = pos(z, true); r.setStart(n1, o1); r.setEnd(n2, o2); return r;
  }
  function dimsOf(b, l) { const o = [], from = l.a - l.lead.length, src = b.str.slice(from, l.b); let m; RX_BR.lastIndex = 0; if (l.ai) while ((m = RX_BR.exec(src))) o.push([from + m.index, from + m.index + m[0].length]); return o.map(([x, y]) => rangeOf(b, x, y)); }
  // Các đoạn [ngữ điệu] trong lượt: nằm trong câu thoại, ngay trước câu thoại, hoặc AI lỡ ghi trong bản dịch
  function cueSpans(b, lines) {
    const o = []; let m; RX_BR.lastIndex = 0;
    while ((m = RX_BR.exec(b.str))) {
      const x = m.index, y = x + m[0].length, t = m[1]; if (rxAny.test(t)) continue; const known = tagCues(t).length > 0;
      if (lines.some(l => x >= l.a - l.lead.length && y <= l.b) ? known || rxViet.test(t) : known && rxViet.test(t) && (lines.length || /^\s*[（(]/.test(b.str))) o.push([x, y]);
    }
    return o;
  }
  const TONED = /^(?![^:：]*(?<!\p{L})(?:anh|em|chị|tôi|mình|cậu|tớ|bạn|tao|mày|cô|chú)(?!\p{L})[^:：]*[:：])\s*[^:：.!?…"“”]{0,70}(?<!\p{L})(?:giọng|thở|cười|thì thầm|thì thào|ngập ngừng|khàn|hít|nghẹn|run|gằn|nức nở|im lặng|micro|mic|cổ họng|nói nhỏ|kìm nén|hắng|tặc lưỡi|lẩm bẩm)(?!\p{L})[^:：.!?…"“”]{0,60}[:：]\s*/iu;
  const viPart = x => { x = x && String(x).replace(/\[[^\]\n]{1,90}\]\s*/g, '').replace(TONED, ''); x = x && !rxAny.test(x) ? cleanVi(String(x)) : ''; return /\p{L}/u.test(x) ? x : ''; };
  const hintNow = () => { const h = new Set(voices().map(v => v.lang).filter(x => x === 'en' || x === 'fr' || x === 'de')); h.vi = voices().some(v => v.lang === 'vi'); return h; };
  const cueMem = new WeakMap();
  function hideCues(turn) {
    const hs = [...hintNow()].join() + (cfg.hide ? 1 : 0), now = hs + turn.textContent; if (cueMem.get(turn) === now) return; hideCues1(turn); cueMem.set(turn, hs + turn.textContent);
  }
  function hideCues1(turn) {
    if (!/[\[［【]/.test(turn.textContent)) return; const hint = hintNow();
    for (const b of blocks(turn, SKIP)) {
      if (!b.who.length && !(cfg.hide && /[\[［【]/.test(b.str))) continue; const cuts = []; for (const [x, y] of [...b.who.map(w => [w.a, w.b]), ...(cfg.hide ? cueSpans(b, findLines(b.str, hint)) : [])].sort((p, q) => p[0] - q[0])) { const z = y + b.str.slice(y).match(/^[ \u00a0]*/)[0].length, l = cuts[cuts.length - 1]; if (l && x <= l[1]) l[1] = Math.max(l[1], z); else cuts.push([x, z]); } if (!cuts.length) continue;
      for (const x of b.nodes) {
        const c = cuts.map(([p, q]) => [Math.max(0, p - x.at), Math.min(x.len, q - x.at)]).filter(([p, q]) => q > p); if (!c.length) continue;
        const o = textOf(x.n); let t = '', p = 0; for (const [u, v] of c) { t += o.slice(p, u); p = v; } t += o.slice(p); if (recOf(x.n)?.s === t) continue;
        ORIG.set(x.n, { o, s: t, cuts: c }); x.n.nodeValue = t;
      }
    }
    if (ORIG.size > 400) for (const n of ORIG.keys()) if (!n.isConnected) ORIG.delete(n);
  }
  function showCues() { for (const [n, x] of ORIG) if (n.nodeValue === x.s) n.nodeValue = x.o; ORIG.clear(); }
  // Danh sách câu thoại của một lượt, có nhớ tạm để chat dài không bị nặng
  const PRON = /^(?:anh|cô|hắn|nó|cậu|chị|ông|bà|gã|y|nàng|chàng|em|người|ai|giọng|chẳng|rồi|sau|lúc|khi|nghe|không|vừa|và|nhưng)$/iu, TOLD = '(?:\\p{L}+ ){0,2}(?:nói|hỏi|đáp|trả lời|gọi|kêu|bảo|quát|hét|thì thầm|lẩm bẩm|reo|cười|gắt|gằn)(?!\\p{L})';
  const TOLD_AF = new RegExp('^[\\s,.–—-]*((?:\\p{Lu}\\p{L}*\\s){1,4}|[Tt]ôi )' + TOLD, 'u'), TOLD_BF = new RegExp('(?:^|[.!?…]\\s*)((?:\\p{Lu}\\p{L}*\\s){1,4}|[Tt]ôi )' + TOLD + '[^.!?…]*[:：,]\\s*$', 'u'), TAG_BF = /(?:^|[.!?…]\s*)((?:\p{Lu}\p{L}*\s?){1,4})[:：]\s*$/u;
  function stranger(l) { if (l.who) return !whoIs(l.who, voices()); const m = plain(l.before).match(TAG_BF) || plain(l.before).match(TOLD_BF) || plain(l.after).match(TOLD_AF); if (!m) return false; const w = norm(m[1]); return !PRON.test(w) && !voices().some(v => v.names.some(n => nameRx(n).test(w))); }
  function linesOf(turn) {
    const hint = hintNow(), sig = [...hint].sort().join() + (hint.vi ? 'vi' + voices().map(v => v.names.join() + v.lang).join(';') : '') + '|' + turn.textContent, c = cache.get(turn);
    if (c && c.sig === sig && c.lines.every(l => l.node.isConnected)) return c.lines;
    let bs, lines = [];
    // Lần đầu bỏ qua khối mã; nếu cả lượt không ra câu nào thì tìm luôn trong đó
    for (const sk of telCode(turn) ? [SKIP2] : [SKIP, SKIP2]) { if (lines.length) break; bs = blocks(turn, sk); bs.forEach((b, i) => { const fs = findLines(b.str, hint); for (const [n, l] of fs.entries()) {
      // Lời dẫn: phần trước câu thoại trong cùng đoạn; quá ngắn thì lùi lên đoạn kể gần nhất
      let nar = n ? plain(b.str.slice(fs[n - 1].b, l.a)) : ''; if (nar.trim().length < 12) nar = plain(b.str.slice(0, l.a)); for (let k = i - 1; nar.trim().length < 12 && k >= 0 && k >= i - 3; k--) nar = plain(bs[k].str) + ' ' + nar;
      const stop = fs[n + 1]?.a ?? b.str.length; nar = nar.split(/(?<=[.!?…])\s+/).slice(-2).join(' ').slice(-220);
      lines.push({ ...l, who: whoOf(bs, i, l, n ? fs[n - 1].b : 0), bi: i, nar, turn, before: b.str.slice(0, l.a), after: b.str.slice(l.b, stop).replace(/(?:^|[.!?…]\s*)[^.!?…]*[:：]\s*$/, ''), prev: i ? bs[i - 1].str : '', tr: ((b.str.slice(l.b, stop).match(/^[\s"”’»:–—-]*[（(]([^）)]{2,300})/) || (n === fs.length - 1 && !b.str.slice(l.b).trim() && bs[i + 1]?.str.match(/^\s*[（(]([^）)]{2,300})/)) || b.str.slice(l.a, l.b).match(/[（(]([^）)]{2,300})/) || [])[1] || ''), node: b.nodes[0].n, dims: dimsOf(b, l), range: rangeOf(b, l.a, l.b) }); } }); }
    // Tiếng Việt: chỉ đọc nhân vật được chọn nói tiếng Việt, và không đọc bản dịch đứng ngay sau câu ngoại ngữ
    if (hint.vi) { const all = lines; lines = all.filter((l, i) => { if (l.lang !== 'vi') return true; l.tr = ''; const p = all[i - 1]; if (!l.who && p && p.lang !== 'vi' && !p.tr && l.bi - p.bi < 2 && !/\p{L}{2}/u.test(l.bi === p.bi ? bs[l.bi].str.slice(p.b, l.a) : bs[p.bi].str.slice(p.b) + bs[l.bi].str.slice(0, l.a))) { p.tr = l.text; return false; } return voiceOf(l)?.lang === 'vi' && !stranger(l); }); }
    lines.forEach((l, i) => { l.i = i; });
    cache.set(turn, { sig, lines, bs });
    if (hint.vi) for (const l of lines) if (l.lang !== 'vi' && viPart(l.tr) && voiceOf(l)?.lang === 'vi') {
        /* chạm vào câu gốc hay câu Việt đều đọc được */
        const b = bs[l.bi], at = b.str.indexOf(l.tr, l.a), nx = bs[l.bi + 1], to = at < 0 && nx ? nx.str.indexOf(l.tr) : -1; try { if (at >= 0) l.range = rangeOf(b, l.a, at + l.tr.length); else if (to >= 0) { const e = rangeOf(nx, to, to + l.tr.length), g = l.range.cloneRange(); g.setEnd(e.endContainer, e.endOffset); l.range = g; } } catch {}
        l.text = viPart(l.tr); l.lang = 'vi'; l.vp = true; l.tr = ''; }
    return lines;
  }

  /* ---------- Cảnh gọi điện ----------
     Nhận ra cuộc gọi từ lời dẫn, khung gọi, lời người dùng nhắn và ký hiệu riêng trong System instructions.
     s: đã nối máy, r: chuông / đang gọi, f: khung cuộc gọi, e: cúp máy, m: không bắt máy, n: tin nhắn thoại */
  const wd = (x, cjk) => new RegExp(`(?<!\\p{L})(?:${x})(?!\\p{L})${cjk ? '|' + cjk : ''}`, 'giu');
  const TEL = [
    ['m', wd('(?:không|chẳng|chưa)(?: \\p{L}+){0,2} (?:bắt|nghe|nhấc|trả lời) (?:máy|điện thoại)|(?:các )?cuộc gọi nhỡ|từ chối (?:cuộc gọi|nghe)|tắt chuông|thuê bao|missed calls?|declin(?:e|es|ed) the call|no answer', '未接来电|未接來電|不在着信|부재중')],
    ['e', wd('(?:cúp|gác|dập|ngắt|buông) (?:máy|điện thoại|cuộc gọi)|(?:kết thúc|ngắt) (?:cuộc )?(?:gọi|điện thoại)|cuộc (?:gọi|điện thoại)(?: đã| vừa| bị| đột ngột){0,3} (?:kết thúc|ngắt|dừng|đứt)|tút(?:[ .…,]+tút)+|(?:sáng|trưa|chiều|tối|ngày) hôm sau|hôm sau|(?:vài|mấy|hai|ba|một|\\d+) (?:ngày|tuần|tháng|tiếng|giờ) sau|call (?:has )?(?:ended|disconnected|dropped)|end(?:ed|s)? (?:the )?call|(?:hangs?|hung|hanging) up|the line (?:goes|went) dead', '挂断|掛斷|挂了电话|通话结束|通話結束|通話終了|電話を切|전화를 끊|통화 ?종료')],
    ['s', wd('(?:bắt|nghe|nhấc|cầm) máy|(?:nghe|trả lời) (?:điện thoại|cuộc gọi|cuộc điện thoại)|nhận cuộc gọi|(?:cuộc gọi|cuộc điện thoại|điện thoại|đường dây|máy)(?: đã| vừa| được){0,3} (?:kết nối|nối máy|được nối|thông)|đang (?:trong cuộc gọi|gọi thoại|gọi video|nói chuyện điện thoại|call)|trong (?:suốt )?cuộc (?:gọi|điện thoại)|đầu dây|đầu bên kia|loa ngoài|áp (?:chiếc )?(?:điện thoại|máy) [^.!?\\n]{0,14}tai|a ?l[oô]+|(?:bấm|nhấn|ấn|vuốt|gạt|chạm)(?: \\p{L}+){0,3} (?:nghe|trả lời)|(?:giọng|nói|tiếng|thở|cười|vọng|vang|truyền)[^.!?\\n]{0,45}(?:qua|trong|từ|bên kia) (?:chiếc |loa |màng loa )?(?:điện thoại|ống nghe|di động|đường dây)|(?:ongoing|active) call|call (?:is )?(?:started|connected|in progress)|(?:picks?|picked) up(?: the (?:phone|call))?|answer(?:s|ed)? the (?:phone|call)|(?:on|over|through) the phone|other end of the line', '接通|接起电话|接起電話|接了电话|接电话|电话那头|電話那頭|通话中|通話中|通話開始|電話に出|電話越し|전화를 받|통화 ?중|수화기')],
    ['f', wd('cuộc gọi(?: \\p{L}+)? (?:đến|tới|video|thoại|từ)|cuộc gọi (?:đến|tới|video|thoại|từ)|đang (?:gọi|kết nối)|(?:incoming|outgoing|video|voice|phone) call', '来电|來電|着信|📞|☎|📲')],
    ['r', wd('gọi (?:điện|video|thoại|lại|cho)|điện cho|(?:bấm|nhấn|ấn) gọi|nút gọi|quay số|(?:chuông|nhạc chuông)(?: điện thoại)?(?: lại| bất ngờ| đột ngột)? (?:reo|đổ|vang|kêu)|đổ chuông|(?:điện thoại|di động)[^.!?\\n]{0,25} (?:reo|rung|đổ chuông|kêu)|(?:phone|cell) (?:rings?|rang|buzz(?:es|ed)?|vibrates?d?)|dial(?:s|ed|ing)?|call(?:s|ing)? (?:him|her|you|me)', '打电话|打電話|電話をかけ|電話が鳴|전화가 |전화를 걸')],
    ['n', wd('tin nhắn (?:thoại|âm thanh|giọng nói)|(?:đoạn|bản|file) ghi âm|hộp thư thoại|voice ?(?:note|message|mail|chat)s?', '语音|語音|ボイスメッセージ|留守電|음성 ?메시지|🎤|🎙')],
  ];
  /* Đã đứng trước mặt nhau thì cuộc gọi coi như xong, dù truyện không ghi "cúp máy" */
  const YOU = '(?:cô|em|anh|cậu|nàng|hắn|chị|bạn|nó|y|mày|\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)*)';
  const MEET = new RegExp(`(?<!\\p{L})(?:(?:tiến|bước|đi|chạy|lao|xích|nhích|sáp|áp)(?: \\p{L}+){0,2} (?:lại gần|đến gần|tới gần|sát|về phía|đến trước mặt|tới trước mặt) ${YOU}|(?:đứng|ngồi|quỳ|dừng|xuất hiện)(?: \\p{L}+){0,3} (?:trước mặt|cạnh|bên cạnh|đối diện) ${YOU}|(?:ôm|kéo|siết|bế)(?: \\p{L}+){0,2} ${YOU} (?:vào lòng|vào ngực|thật chặt)|(?:nắm|cầm|siết|nắm lấy|giữ)(?: \\p{L}+){0,2} (?:cổ tay|bàn tay|tay) (?:của )?${YOU}|mở cửa(?: \\p{L}+){0,4} thấy ${YOU}|(?:khóa|dán|ghim|rơi)(?: \\p{L}+){0,3} (?:lấy|vào|lên) ${YOU} đang (?:đứng|ngồi|nằm))(?!\\p{L})`, 'gu');
  const DREAM = /(?<!\p{L})(?:như|tưởng|ước|giá mà|giá như|nhớ|hồi|lúc trước|ngày xưa|hôm|muốn|sẽ|định|nếu|mơ|không thể|chưa|lát nữa|màn hình|video|ảnh)(?!\p{L})[^.!?\n]*$/iu;
  const NOT = /(?<!\p{L})(?:không|chưa|đừng|chẳng|khỏi|định|toan|suýt|sẽ|nếu|muốn|cần|lát nữa|don't|didn't|not|won't)(?: \p{L}+)?\s*$/iu;
  const HELLO = /^[^\p{L}]{0,3}(?:a ?l[oô]|dạ|ừ|ơi|anh đây|em đây|nghe đây|喂|哈[喽啰]|你好|哪位|是我|もし|はい|여보세요|응|네|алл?[оё]|да[,.?!… ]|all[oôó]|oui|hell?o|hallo|ja(?!\p{L})|hi|hey|yeah|yes)/iu, VIATEL = /[\[［【][^\]］】]*(?:điện thoại|ống nghe|qua máy|qua loa|đầu dây|(?:on|over|through) the phone|phone voice|telephone)[^\]］】]*[\]］】]/iu;
  const FRAME = /^[^\p{L}]*(?:cuộc gọi|đang gọi|incoming|call |calling|kết nối|📞|☎|đã (?:kết nối|kết thúc))/iu;
  let calls = load('calls', {}), force = null;       // { idChat: { on, who, t, mk: { s, e, all } } }
  const mkOf = () => calls[cid]?.mk || { s: [], e: [] };
  function putCall(x) { calls = load('calls', {}); calls[cid] = { ...calls[cid], ...x, t: Date.now() }; const ks = Object.keys(calls); if (ks.length > 80) ks.sort((a, b) => calls[a].t - calls[b].t).slice(0, ks.length - 80).forEach(k => delete calls[k]); save('calls', calls); }
  const telCode = t => { const c = t.querySelector('pre,code'); return !!c && [...t.querySelectorAll('pre,code')].some(x => TEL.some(([k, rx]) => k !== 'n' && k !== 'm' && (rx.lastIndex = 0, rx.test(x.textContent)))); };
  /* Dò dấu hiệu gọi điện khá nặng: đoạn nào đã dò rồi thì nhớ kết quả */
  let telMk = null; const telMem = new Map();
  function telEvents0(str, user) {
    const mk = mkOf(), mj = JSON.stringify([mk.s, mk.e]); if (mj !== telMk) { telMk = mj; telMem.clear(); } const k = (user ? 'u' : 'c') + str; let v = telMem.get(k); if (v) return v;
    v = telScan(str, user); if (telMem.size > 1500) telMem.clear(); telMem.set(k, v); return v;
  }
  function telScan(str, user) {
    // Lời trong ngoặc kép và bản dịch không phải diễn biến, trừ chữ trên màn hình như "Cuộc gọi đến"
    const pad = (m, inner) => FRAME.test(inner || '') ? m : ' '.repeat(m.length);
    let x = user ? str : str.replace(QUOTES, (m, ...g) => pad(m, g.slice(0, 7).find(y => y != null))); if (!user) x = x.replace(/[（(]([^（()）\n]*)[）)]/g, pad);
    const out = [], hit = (p, z) => out.some(o => p < o.z && z > o.p);
    const low = str.toLowerCase(), mk = mkOf(); for (const k of ['e', 's']) for (const w of mk[k]) { const p = low.indexOf(w); if (p >= 0 && !hit(p, p + w.length)) out.push({ p, z: p + w.length, k }); }
    for (const [k, rx] of TEL) { rx.lastIndex = 0; let m; while ((m = rx.exec(x))) {
      const p = m.index, z = p + m[0].length; if (hit(p, z)) continue; const no = k !== 'm' && k !== 'n' && NOT.test(x.slice(Math.max(0, p - 30), p));
      if (no) { out.push({ p, z, k: '' }); continue; }
      if (k === 'e' && /^ (?:đây|nhé|nha|đi|à|hả|trước)(?!\p{L})/iu.test(x.slice(z))) { out.push({ p, z, k: '' }); continue; }
      if (/^[📞☎📲]/u.test(m[0]) && (/^[\ufe0f\s:+(]*\d{3}/u.test(x.slice(z)) || out.some(o => (o.k === 'e' || o.k === 'm') && Math.abs(o.p - p) < 60))) continue;
      out.push({ p, z, k });
    } }
    if (!user) { MEET.lastIndex = 0; let m; while ((m = MEET.exec(x))) if (!DREAM.test(x.slice(Math.max(0, m.index - 60), m.index)) && !hit(m.index, m.index + m[0].length)) out.push({ p: m.index, z: m.index + m[0].length, k: 'g' }); }
    return out.filter(o => o.k).sort((a, b) => a.p - b.p);
  }
  // Đi qua một lượt, cập nhật trạng thái cuộc gọi và đánh dấu câu nào nói qua điện thoại
  function walkTel(t, st) {
    const who = x => { const n = norm(x); let b = Infinity; for (const v of voices()) for (const y of v.names) { const m = nameRx(y).exec(n); if (m && m.index < b) { b = m.index; st.who = v.names[0]; } } };
    if (isUser(t)) { const ux = userText(t); for (const e of telEvents(ux, true)) { st.n++; if (e.k === 's') { st.on = true; st.pend = ''; } else if (e.k === 'e' || e.k === 'm') { st.on = false; st.pend = ''; } else if (e.k !== 'n' && !st.on) st.pend = 'u'; } if (st.n) who(ux.slice(0, 600)); return; }
    const ls = linesOf(t), bs = cache.get(t)?.bs || [], it = ls.map(l => ({ bi: l.bi, p: l.a, l }));
    bs.forEach((b, bi) => { for (const e of telEvents(b.str)) { if (b.el.closest('li') && !ls.some(l => l.bi > bi || (l.bi === bi && l.a > e.p))) continue; it.push({ bi, p: e.p, k: e.k, b }); } });
    it.sort((a, b) => a.bi - b.bi || a.p - b.p); let fr = -9, note = -9; const own = st.pend;
    for (const x of it) {
      if (x.k) { st.n++; if (x.k === 's') { st.on = true; st.pend = ''; who(x.b.str); } else if (x.k === 'e') { if (st.on && !st.who) who(x.b.str); st.on = false; } else if (x.k === 'm') { st.on = false; st.pend = ''; fr = -9; } else if (x.k === 'g') { st.n--; if (st.on && !mkOf().all && !/đầu dây|bên kia|màn hình|video/iu.test(x.b.str)) { st.on = false; st.pend = ''; } } else if (x.k === 'n') note = x.bi; else { if (!st.on && !st.pend) st.pend = 'r'; if (x.k === 'f') fr = x.bi; who(x.b.str); } continue; }
      const l = x.l, cue = VIATEL.test(bs[l.bi].str.slice(l.a - l.lead.length, l.b)), near = l.bi - fr <= 3; if (!st.on && (cue || /^[^\p{L}]{0,3}a ?l[oô](?!\p{L})/iu.test(l.text) || (st.pend && (st.pend === 'u' || near || HELLO.test(l.text))))) { st.on = true; st.pend = ''; }
      l.call = st.on || l.bi - note <= 2; l.peer = l.call ? st.who : '';
    }
    // Không ai được gọi tên trong cuộc gọi: lấy người vừa có mặt gần nhất
    if (!st.who && ls.some(l => l.call)) { const ts = turns(); for (let i = ts.indexOf(t), k = 0; i >= 0 && k < 6 && !st.who; i--, k++) if (!isUser(ts[i])) who(plain(ts[i].textContent)); }
    for (const l of ls) if (l.call && !l.peer) l.peer = st.who;
    if (own === 'u' && st.pend === 'u') st.pend = '';
  }
  const hasMem = new WeakMap(), userMem = new WeakMap();
  const hasText = t => { const n = t.textContent.length, m = hasMem.get(t); if (m && m.n === n) return m.v; const v = blocks(t, SKIP).length > 0; hasMem.set(t, { n, v }); return v; };
  const userText = t => { const c = t.textContent, m = userMem.get(t); if (m && m.c === c) return m.v; const v = blocks(t, SKIP).map(b => b.str).join('\n'); userMem.set(t, { c, v }); return v; };
  // Trạng thái trước lượt t: chỉ xét các lượt liền kề còn chữ (AI Studio bỏ chữ của lượt ở xa)
  function telBefore(t) {
    const ts = turns(), k = ts.indexOf(t), st = { on: !!mkOf().all, pend: '', who: '', n: 0 }; let i = k; while (i > 0 && k - i < 14 && hasText(ts[i - 1])) i--;
    const kept = calls[cid]; if (i > 0 && k >= ts.length - 3 && kept) { st.on = !!kept.on; st.who = kept.who || ''; } else if (kept?.who) st.who = kept.who;
    for (; i < k; i++) { walkTel(ts[i], st); if (force?.t === ts[i]) { st.on = force.on; st.pend = ''; } } return st;
  }
  const telEvents = remember(telEvents0, (x, u) => cid + (u ? 1 : 0) + mkSig() + x), mkSig = () => { const m = calls[cid]?.mk; return m ? JSON.stringify(m) : ''; };
  function markCalls(t) { const st = telBefore(t); walkTel(t, st); if (force?.t === t) st.on = force.on; return { st, ls: linesOf(t) }; }
  // Ký hiệu riêng của prompt, ví dụ [CALL_START], /goi, 【通话】
  let mkKey = '';
  function learnCall(raw) {
    const key = cid + raw.length + raw.slice(0, 60) + raw.slice(-120); if (key === mkKey) return; mkKey = key; const s = new Set(), e = new Set(), ABOUT = /điện thoại|cuộc gọi|gọi (?:điện|thoại|video)|nghe máy|bắt máy|cúp máy|phone|\bcall|voice call|通话|通話|電話|电话|통화|전화|📞|☎/iu, OFF = /kết thúc|cúp|ngắt|gác máy|\bend|hang|stop|_off|结束|挂|終了|종료/iu;
    for (const line of raw.normalize('NFC').split('\n')) {
      if (!ABOUT.test(line)) continue; let m; const rx = /`([^`\n]{2,50})`|([\[【<][^\]】>\n]{2,50}[\]】>])|(?:^|[\s"“(])(\/[\p{L}_-]{2,20})/gu;
      while ((m = rx.exec(line))) { let w = (m[1] || m[2] || m[3]).trim(); const c = w.slice(1).search(/[:：|{…]/); if (c > 0) w = w.slice(0, c + 1); w = w.trim().toLowerCase(); if (w.length < 4 || (w[0] !== '/' && w[0] !== '<' && !ABOUT.test(w) && !/gọi|voice/iu.test(w))) continue; (OFF.test(w) || (!ABOUT.test(w) && OFF.test(line.slice(Math.max(0, m.index - 25), m.index) + line.slice(rx.lastIndex, rx.lastIndex + 25))) ? e : s).add(w); }
    }
    const all = /(?:toàn bộ|mọi|tất cả|cả)[^.\n]{0,60}(?:qua điện thoại|cuộc gọi)|chỉ (?:nói chuyện|giao tiếp|liên lạc) qua (?:điện thoại|cuộc gọi)|(?:entire|whole)[^.\n]{0,60}(?:phone call|over the phone)/iu.test(raw), mk = { s: [...s].filter(x => !e.has(x)).slice(0, 12), e: [...e].slice(0, 12), all };
    if (JSON.stringify(mk) !== JSON.stringify(calls[cid]?.mk || { s: [], e: [], all: false })) putCall({ mk });
  }

  /* ---------- Giọng của từng nhân vật ---------- */
  const chatId = () => (location.pathname.match(/\/prompts\/([^/?#]+)/) || [, 'new_chat'])[1];
  let cid = chatId(), firstTurn = null;
  const voices = () => chats[cid]?.voices || [];
  const ALL = 'Mọi nhân vật';
  // Hai mục cùng tên thì gộp làm một, mục mới hơn và có giọng Fish được ưu tiên
  function dedupe(vs) {
    const out = []; for (const v of vs) {
      const i = out.findIndex(o => o.names.some(a => v.names.some(b => norm(a) === norm(b)))); if (i < 0) { out.push(v); continue; }
      const o = out[i], win = v.id || !o.id ? v : o, alts = [...altsOf(win)]; for (const a of [...altsOf(o), ...altsOf(v)]) if (!alts.some(x => x.id === a.id)) alts.push(a);
      out[i] = { ...win, names: [...new Set([...win.names, ...o.names, ...v.names])].slice(0, 5), alts: alts.slice(0, 12) };
    }
    return out;
  }
  // Tab khác vừa đổi giọng hoặc vừa nối Fish thì tab này cập nhật theo
  let syncS = '';
  function sync() {
    const rw = k => hasGM ? GM_getValue(k) : localStorage.getItem('ggdoc_' + k), sg = cid + '|' + rw('key') + '|' + rw('chats'); if (sg === syncS) return; syncS = sg;
    const k = load('key', ''), c = load('chats', {}); let ch = 0; if (k !== key) { key = k; fishRest = 0; warned.clear(); ch = 1; }
    if (JSON.stringify(c[cid]) !== JSON.stringify(chats[cid])) ch = 1; else if (chats[cid]) c[cid] = chats[cid]; chats = c; const vs = voices(), d = dedupe(vs); if (d.length !== vs.length) { setVoices(d); ch = 1; }
    if (ch && open && (view === 'home' || view === 'fish')) renderSheet();
  }
  function setVoices(v) {
    v = dedupe(v); chats = load('chats', {});
    if (v.length) chats[cid] = { voices: v, t: Date.now() }; else delete chats[cid];
    const ks = Object.keys(chats); if (ks.length > 1500) ks.sort((a, b) => chats[a].t - chats[b].t).slice(0, ks.length - 1500).forEach(k => delete chats[k]);
    save('chats', chats);
  }
  let favs = load('favs', []);               // [{ id, name, g, lang }]
  const isFav = id => favs.some(f => f.id === id);
  const saveFavs = () => save('favs', favs = favs.slice(-1000));
  function flipFav(a, lang) { favs = load('favs', []); if (isFav(a.id)) favs = favs.filter(f => f.id !== a.id); else favs.push({ id: a.id, name: a.name || '', g: a.g || '', lang }); saveFavs(); }
  const altText = a => `${linkOf(a.id)}${a.name ? ' ' + a.name : ''}${GEN[a.g] ? ` (${GEN[a.g].toLowerCase()})` : ''}`;
  const favCode = () => Object.keys(LANGS).map(l => { const x = favs.filter(f => f.lang === l); return x.length ? `[kho giọng | ${l} | ${x.map(altText).join(', ')}]` : ''; }).filter(Boolean).join('\n');
  function readFavs(t) { const out = []; for (const m of t.normalize('NFC').matchAll(/\[\s*kho gi[oọ]ng\s*\|\s*(zh|ja|ko|en|ru|fr|de|vi)\s*\|([^\]]*)\]/gi)) for (const a of parseAlts(m[2], 300)) out.push({ g: '', ...a, lang: m[1].toLowerCase() }); return out; }
  const GEN = { m: 'Nam', f: 'Nữ' };
  const HER = /(?<!\p{L})(?:female|woman|women|girl|lady|she|her|princess|queen|mother|sister|femme|fille|dame|frau|mädchen|weiblich\p{L}*|nữ|cô gái|chị|женск\p{L}*|женщин\p{L}*|девушк\p{L}*|девочк\p{L}*)(?!\p{L})|女|少女|姐|妹|御姐|萝莉|お姉|여자|여성|소녀|누나|언니/iu, HIM = /(?<!\p{L})(?:male|man|men|boy|guy|gentleman|he|his|prince|king|father|brother|homme|garçon|monsieur|mann|junge|männlich\p{L}*|nam|chàng trai|anh|мужск\p{L}*|мужчин\p{L}*|парен\p{L}*|мальчик\p{L}*)(?!\p{L})|男|少年|大叔|哥|弟|お兄|남자|남성|소년|오빠/iu;
  const genGuess = x => { for (const t of [x.title || '', x.description || '']) { const f = HER.test(t), m = HIM.test(t); if (f !== m) return f ? 'f' : 'm'; } return ''; };
  const genOf = tags => { const t = (tags || []).map(x => String(x).toLowerCase()); return t.includes('female') ? 'f' : t.includes('male') ? 'm' : ''; };
  const altsOf = v => v.alts?.length ? v.alts : v.id ? [{ id: v.id, name: '' }] : [];
  const cleanName = x => tidy(String(x || '')).replace(/[|\[\],]/g, ' ').replace(/https?:\S+/g, '').trim().slice(0, 40);
  /* Đọc tiếng Việt cho xuôi tai: bung chữ viết tắt, số giờ, chữ kéo dài. Chữ trên màn hình giữ nguyên, chỉ dẫn [...] không đụng tới. */
  const CHAT = { ko: 'không', k: 'không', kh: 'không', hok: 'không', hong: 'hông', dc: 'được', 'đc': 'được', dk: 'được', 'đk': 'được', j: 'gì', gi: 'gì', vs: 'với', ns: 'nói', bt: 'biết', bik: 'biết', bit: 'biết', lm: 'làm', mk: 'mình', mik: 'mình', ntn: 'như thế nào', trc: 'trước', ng: 'người', nx: 'nữa', r: 'rồi', cx: 'cũng', cg: 'cũng', thik: 'thích', iu: 'yêu', chx: 'chưa', chs: 'chả hiểu sao', ch: 'chưa', bh: 'bây giờ', bjo: 'bây giờ', nma: 'nhưng mà', nhma: 'nhưng mà', vl: 'vãi', ok: 'ô kê', oke: 'ô kê', okie: 'ô kê', 'tp': 'thành phố', a: 'anh', e: 'em', m: 'mày', t: 'tao' };
  const LONE = new Set(['k', 'j', 'r', 'a', 'e', 'm', 't', 'ch', 'ng', 'gi']);
  function sayVi(x) {
    return x.split(/(\[[^\]]*\])/).map(p => p[0] === '[' ? p : p
      .replace(/\b(\d{1,2})[h:](\d{2})\b/g, (_, h, m) => `${+h} giờ${+m ? ' ' + +m : ''}`).replace(/\b(\d{1,2})h\b/g, '$1 giờ').replace(/(\d)\s*%/g, '$1 phần trăm').replace(/(\d)\s*(?:km)\b/g, '$1 ki lô mét').replace(/(\d)\s*(?:kg)\b/g, '$1 ki lô')
      .replace(/(\p{L})\1{2,}/gu, '$1$1').replace(/([!?])[!?]{2,}/g, '$1').replace(/\.{4,}|…{2,}/g, '…')
      .replace(/(?<![\p{L}\d'’])\p{L}{1,4}(?![\p{L}\d'’])/gu, (w, at, all) => { const l = w.toLowerCase(), y = Object.hasOwn(CHAT, l) ? CHAT[l] : ''; if (!y || (LONE.has(l) && (w !== l || !/\p{L}{2}/u.test(all)))) return w; return w[0] === l[0] ? y : y[0].toUpperCase() + y.slice(1); })).join('');
  }
  const VI_SND = [[/chuckl/, 'cười khẽ'], [/laugh/, 'cười'], [/sigh|exhal/, 'thở dài'], [/inhal/, 'hít một hơi sâu'], [/gasp/, 'giật mình'], [/swallow/, 'nuốt nước bọt'], [/throat/, 'hắng giọng'], [/sob/, 'nức nở'], [/sniff/, 'sụt sịt'], [/pant/, 'thở dốc'], [/yawn/, 'ngáp'], [/groan/, 'rên khẽ'], [/huff/, 'hừ mũi'], [/click/, 'tặc lưỡi'], [/hiss/, 'xuýt xoa'], [/break/, 'ngừng một chút']];
  const VI_MOOD = [[/holding back tears|fighting tears/, 'nén khóc'], [/crying|in tears|through tears/, 'giọng nghẹn vì khóc'], [/threat/, 'gằn giọng'], [/self-mock|bitter/, 'chua chát'], [/tired anger|hurt more than angry/, 'giận mà mệt mỏi'], [/angry|anger|furious/, 'giận dữ'], [/annoy|irritat|impatient/, 'bực bội'], [/jealous/, 'hờn ghen'], [/possessive/, 'chiếm hữu'], [/seductive/, 'quyến rũ'], [/teas|playful|grin|about to laugh/, 'trêu chọc'], [/mocking|sarcas/, 'mỉa mai'], [/awkward|embarrass|flustered/, 'ngượng ngùng'], [/shy|shyly/, 'thẹn thùng'], [/scared|frighten|fear|panic/, 'sợ hãi'], [/worr|anxious|concern/, 'lo lắng'], [/guilt|apolog/, 'áy náy'], [/sad|hurt|sorrow|grief/, 'buồn'], [/longing/, 'nhớ nhung'], [/tender|loving|fond|affection/, 'dịu dàng, thân mật'], [/reassur|warm/, 'ấm áp'], [/relie/, 'nhẹ nhõm'], [/happy|joy|excited|delight|bright/, 'vui vẻ'], [/surpris|startled|caught off guard/, 'ngạc nhiên'], [/suspic|prob/, 'dò xét'], [/curious/, 'tò mò'], [/cold|emotionless|stern/, 'lạnh lùng'], [/sleepy|drows|half asleep/, 'ngái ngủ'], [/tired|exhaust|weary/, 'mệt mỏi'], [/weak|fragile|vulnerable|pain/, 'yếu ớt'], [/helpless|resigned/, 'bất lực'], [/absent|distant/, 'lơ đãng'], [/thoughtful/, 'trầm ngâm'], [/serious|grave|solemn/, 'nghiêm túc'], [/hesitant|tentative|careful/, 'ngập ngừng'], [/lazy|languid/, 'lười biếng'], [/arrogant|confident/, 'tự tin'], [/casual|matter-of-fact/, 'thản nhiên'], [/calm|composed|steady/, 'bình thản'], [/smil/, 'vừa nói vừa cười'], [/strong emotion/, 'đầy cảm xúc'], [/gentle|soft voice/, 'nhẹ nhàng'], [/energetic/, 'sôi nổi']];
  const VI_HOW = [[/whisper/, 'thì thầm'], [/shout|yell/, 'hét lên'], [/loud/, 'nói to'], [/hoarse|husky|rough/, 'giọng khàn'], [/trembl|shak|broken|crack/, 'giọng run'], [/very softly|lowered|soft-spoken|small voice|quiet/, 'nói nhỏ'], [/low|deep/, 'giọng trầm'], [/muffled|nasal|stuffy/, 'giọng nghẹt'], [/out of breath|breathless|shallow breath/, 'hụt hơi'], [/fast|rush|quick/, 'nói nhanh'], [/slow|dragging|each word/, 'nói chậm rãi'], [/trailing/, 'nhỏ dần cuối câu'], [/clenched/, 'nghiến răng']];
  /* ---------- Từ nhãn cảm xúc sang lời chỉ đạo diễn viên ----------
     Fish diễn thật hơn khi được tả cảm xúc, ý định và nhịp nói, thay vì một nhãn khô như [angry]. Chỉ đổi nhãn chung của tool;
     chỉ dẫn đã tả kỹ (theo tính cách, cảnh khóc, AI tự ghi) giữ nguyên. Mỗi mục: nhãn, [tiếng Anh], [tiếng Việt]. */
  const STAGE = [
    ['low and threatening', ['dangerously quiet, slow, meaning every word', 'low and controlled, a threat under each word'], ['nhỏ và chậm một cách đáng sợ, từng chữ đều là thật']],
    ['suppressed anger, tense', ['keeping the anger down, low and tight, almost too calm'], ['nén giận, giọng thấp và căng, bình tĩnh đến lạ']],
    ['angry', ['irritated and out of patience, clipped, words coming sharp', 'annoyed for real, short breath, biting the words off'], ['bực thật, hết kiên nhẫn, câu ngắn và gắt']],
    ['mocking, sarcastic', ['dry sarcasm, a slight drawl, smiling without warmth'], ['mỉa mai khô khốc, hơi kéo giọng, cười mà không ấm']],
    ['cold, humorless laugh', ['a short cold laugh in the voice, full of contempt'], ['cười nhạt trong giọng, đầy khinh miệt']],
    ['disgusted', ['disgusted, pushing the words away, short'], ['ghê tởm, buông chữ như muốn đẩy ra xa']],
    ['stern, commanding', ['a firm order, clear and even, not going to repeat it'], ['ra lệnh dứt khoát, rõ và đều, không nói lần hai']],
    ['cold, distant', ['flat and distant, answering just enough, not interested'], ['lạnh và xa, trả lời cho có, không muốn nói thêm']],
    ['flat and emotionless', ['empty, no feeling left in the voice, even pace'], ['trống rỗng, giọng đều, không còn cảm xúc']],
    ['teasing, playful', ['teasing with a crooked smile, drawing the words out, enjoying it', 'half laughing, poking fun at someone they like'], ['trêu với nụ cười lệch, kéo chữ ra, thích thú', 'nửa cười nửa chọc người mình thích']],
    ['sulking, childishly pouting', ['pouting, a little hurt, pretending not to care'], ['dỗi, hơi tủi, làm như không thèm để ý']],
    ['coaxing and affectionate, slightly spoiled', ['clingy and affectionate, a playful whine, stretching the ends of words'], ['nũng nịu, bám người, kéo dài cuối câu']],
    ['jealous, bitter', ['jealous, trying to sound casual and failing'], ['ghen, cố nói như không mà lộ hết']],
    ['possessive, intense', ['intense and certain, low, leaving no room to argue'], ['chắc và mạnh, giọng thấp, không cho cãi']],
    ['low and seductive', ['low and very close, slow, almost a murmur, a smile underneath'], ['trầm và thật gần, chậm, gần như thì thầm, thoáng cười']],
    ['excited, delighted', ['genuinely delighted, bright, words tumbling out a little fast', 'happy and bouncing, almost laughing while talking'], ['vui thật lòng, giọng sáng, nói hơi nhanh vì háo hức', 'mừng rỡ, vừa nói vừa muốn cười']],
    ['proud, smug', ['pleased with themselves, chin up, showing off a little'], ['khoái chí, hơi khoe, tự đắc']],
    ['relieved', ['tension finally dropping, a breathy little smile'], ['nhẹ cả người, thở ra, thoáng cười']],
    ['surprised', ['stunned, voice lifting, barely believing it', 'caught off guard, a beat late, disbelief'], ['sững lại, giọng vút lên, chưa tin nổi']],
    ['shy, embarrassed', ['flustered, words stumbling, voice getting smaller'], ['ngượng, nói vấp, giọng nhỏ dần']],
    ['awkward, forced smile', ['forcing a smile, slightly too bright, uncomfortable'], ['cười gượng, giọng hơi vui quá mức, không thoải mái']],
    ['pretending to be fine, slightly fake', ['acting fine, light on the surface, strain underneath'], ['làm như ổn, ngoài nhẹ tênh mà trong gồng lên']],
    ['hesitant', ['unsure, starting and stopping, choosing the words'], ['phân vân, nói rồi ngừng, lựa từng chữ']],
    ['tentative, careful', ['careful, testing whether it is okay to say this'], ['dè dặt, vừa nói vừa dò ý']],
    ['frightened, panicked', ['scared, breath short, thin and urgent'], ['sợ, thở gấp, giọng mỏng và gấp gáp']],
    ['worried, concerned', ['worried, a little too fast, gentle but tense', 'concerned, leaning in, soft and anxious'], ['lo, nói hơi nhanh, dịu mà căng']],
    ['moved, touched', ['touched, voice softening, a little thick'], ['xúc động, giọng mềm lại và hơi nghẹn']],
    ['tender, loving', ['warm and close, talking softly to someone they love, unhurried', 'gentle and fond, low voice, all attention on one person'], ['ấm và gần, nói khẽ với người mình thương, không vội', 'cưng chiều, giọng thấp, dồn hết chú ý vào một người']],
    ['gentle, soft', ['gentle and unhurried, soft edges on every word'], ['nhẹ nhàng, thong thả, chữ nào cũng mềm']],
    ['warm, reassuring', ['calm and comforting, slow and steady'], ['vỗ về, chậm và vững']],
    ['longing', ['missing someone badly, soft, lingering on the words'], ['nhớ da diết, khẽ, nấn ná từng chữ']],
    ['pleading', ['asking for real, pride gone, voice soft and urgent'], ['xin thật lòng, bỏ hết sĩ diện, khẽ mà gấp']],
    ['sincere, earnest', ['serious and honest, steady, giving each phrase room'], ['nghiêm túc, thật lòng, nói chắc và có khoảng nghỉ']],
    ['sad, wistful', ['quietly sad, letting it go, slower and lower'], ['buồn lặng, như buông đi, chậm và thấp dần']],
    ['bitter, self-mocking', ['a bitter half smile, dry, tired of it all'], ['cười chua chát, khô, đã chán chuyện này']],
    ['guilty, apologetic', ['guilty, voice lowered, unable to look up'], ['áy náy, hạ giọng, không dám nhìn lên']],
    ['resigned, helpless', ['giving up, a flat breath out, no fight left'], ['buông xuôi, thở ra, không còn sức cãi']],
    ['fragile, vulnerable', ['small and weak, barely enough breath'], ['yếu và nhỏ, gần như hụt hơi']],
    ['tired, weary', ['worn out, heavy and slow, breath leaking out'], ['mệt rã, nặng và chậm, hơi thở buông theo chữ']],
    ['sleepy, drowsy', ['half asleep, mumbling, thick and slow'], ['nửa tỉnh nửa mê, lầm bầm, giọng dính và chậm']],
    ['drunk, slurred', ['drunk, loose and slurred, sliding between words'], ['say, giọng nhão, chữ dính vào nhau']],
    ['strained, in pain', ['hurting, teeth clenched, forcing the words out'], ['đau, nghiến răng, ép từng chữ ra']],
    ['suspicious, probing', ['suspicious, slow, testing the answer'], ['nghi ngờ, chậm, dò từng phản ứng']],
    ['impatient', ['impatient, quick, already moving on'], ['sốt ruột, nhanh, muốn xong cho rồi']],
    ['thoughtful, lost in thought', ['thinking out loud, slow, small pauses between ideas'], ['vừa nghĩ vừa nói, chậm, có quãng ngừng']],
    ['absent-minded, distant', ['mind somewhere else, slow, trailing off'], ['đầu óc để đâu, chậm, câu trôi đi']],
    ['curious', ['curious, leaning in, light upward tone'], ['tò mò, ghé lại gần, giọng nhẹ và lên cuối câu']],
    ["hateful, venomous", ["cold hatred spilling out, spitting the words"], ["hận thấu xương, phun từng chữ"]],
    ["contemptuous, looking down", ["looking down on them, slow, not worth the effort"], ["coi thường, chậm rãi, chẳng buồn nói"]],
    ["curt, clipped", ["curt, two words at a time, no softness"], ["cụt lủn, không một chút mềm"]],
    ["reproachful, hurt", ["blaming them because it hurts, voice tight"], ["trách vì đau, giọng siết lại"]],
    ["grumbling fondly", ["grumbling but clearly fond of them"], ["cằn nhằn mà cưng ra mặt"]],
    ["encouraging, uplifting", ["lifting them up, bright and steady"], ["tiếp sức, sáng và vững"]],
    ["caring, attentive", ["attentive and caring, checking on them"], ["để ý từng chút, hỏi han"]],
    ["flirtatious, playful", ["flirting openly, lazy smile, enjoying the reaction"], ["tán lộ liễu, cười lười biếng"]],
    ["despairing, hollow", ["nothing left to hold on to, voice hollow and cracking"], ["không còn gì để bám, giọng rỗng và vỡ"]],
    ["full of regret", ["regretting it, slow, wishing it had gone differently"], ["tiếc nuối, chậm, ước gì khác đi"]],
    ["restless, on edge", ["on edge, cannot stay still, uneven pace"], ["đứng ngồi không yên, nhịp lộn xộn"]],
    ["content, satisfied", ["satisfied, relaxed, a slow smile"], ["hài lòng, thả lỏng, cười chậm"]],
    ["gloating", ["gloating, savoring it"], ["hả hê, tận hưởng"]],
    ["confident, assured", ["sure of every word, relaxed and strong"], ["chắc từng chữ, thoải mái mà vững"]],
    ["grateful, heartfelt", ["truly thankful, warm, a little thick"], ["biết ơn thật lòng, ấm, hơi nghẹn"]],
    ["admiring, impressed", ["openly impressed, voice lifting"], ["nể thật sự, giọng nâng lên"]],
    ["nostalgic, far away", ["remembering, slow and warm, far away"], ["nhớ chuyện cũ, chậm và ấm, xa xăm"]],
    ["bored, fed up", ["fed up, flat, dragging a little"], ["chán ngán, phẳng, hơi lê thê"]],
    ["annoyed", ["annoyed, short, holding back more"], ["khó chịu, ngắn, còn nhịn"]],
    ["urgent, hurrying them", ["urgent, pushing them to move now"], ["gấp, giục đi ngay"]],
    ["careless, shrugging it off", ["shrugging, could not care less"], ["nhún vai, chẳng thèm bận tâm"]],
    ["provocative, daring them", ["daring them, chin up, a dangerous smile"], ["thách thức, hất cằm, cười nguy hiểm"]],
    ["firm, resolute", ["mind made up, steady and strong"], ["đã quyết, vững và mạnh"]],
    ["respectful, polite", ["respectful, measured, careful with every word"], ["kính cẩn, chừng mực, giữ lời"]],
    ["formal and distant", ["polite but keeping a wall up"], ["lịch sự mà giữ khoảng cách"]],
    ["flattering, ingratiating", ["sweet-talking them, too nice on purpose"], ["ngọt nhạt cố ý"]],
    ["evasive, hiding something", ["dodging, a beat too quick, hiding something"], ["lảng đi, nhanh hơn một nhịp, đang giấu"]],
    ["mysterious, hinting", ["letting out only half, slow, enjoying the secret"], ["nói nửa chừng, chậm, thích giữ bí mật"]],
    ["pitying", ["feeling sorry for them, low and slow"], ["thương hại, thấp và chậm"]],
    ["sympathetic, understanding", ["understanding, warm, taking their side"], ["hiểu và đứng về phía họ"]],
    ["hurt, wounded", ["wounded, trying to keep the voice level"], ["bị tổn thương, cố giữ giọng bằng"]],
    ["calm, composed", ["calm and even, fully in control"], ["bình thản, đều, làm chủ hoàn toàn"]],
    ["lazy, languid", ["lazy, words sliding out"], ["lười nhác, chữ trôi ra"]],
    ["hopeful, expectant", ["hoping, a little breath of excitement held back"], ["mong chờ, nén háo hức"]],
    ["passionate, burning", ["passionate, intense, words pouring out"], ["nồng cháy, dồn dập tuôn ra"]],
    ["manic, unhinged", ["unhinged, swinging between calm and wild"], ["mất kiểm soát, lúc êm lúc dữ"]],
    ["obsessive, fixated", ["fixated, too close, too calm"], ["ám ảnh, quá gần, quá êm"]],
    ['casual, matter-of-fact', ['offhand and relaxed, like it is nothing'], ['thuận miệng, thoải mái, như chuyện nhỏ']],
  ];
  // Cách phát ra tiếng: ghép sau lời chỉ đạo, tối đa hai
  const STAGE_HOW = [['whispering', 'whispered', 'thì thầm'], ['speaking very softly', 'very quiet', 'nói thật khẽ'], ['mumbling', 'mumbled', 'lầm bầm'], ['shouting', 'shouting', 'hét lên'], ['calling out loudly', 'calling out loud', 'gọi to'], ['speaking through clenched teeth', 'through clenched teeth', 'rít qua kẽ răng'], ['hoarse, husky voice', 'husky voice', 'giọng khàn'], ['low, deep voice', 'low voice', 'giọng trầm'], ['voice trembling', 'voice shaking', 'giọng run'], ['voice catching in the throat', 'voice catching', 'giọng nghẹn'], ['out of breath, short halting phrases', 'out of breath', 'hụt hơi'], ['pitch jumping up', 'voice jumping up', 'giọng vút cao'], ['muffled voice', 'muffled', 'giọng bị nghẹt'], ['speaking fast, rushed', 'rushed', 'nói gấp'], ['speaking slowly, stressing each word', 'slowly, weighing each word', 'chậm, nhấn từng chữ'], ['dragging out the words', 'drawing the words out', 'kéo dài chữ'], ['trailing off at the end', 'trailing off', 'nhỏ dần cuối câu']];
  // Vài cặp đi chung có cách diễn riêng
  const STAGE_MIX = [[/shouting.*angry|angry.*shouting/, 'shouting in real anger, voice raw, words hitting hard', 'quát lên vì giận thật, giọng thô, chữ nện xuống'], [/shouting.*(?:frightened|worried)|(?:frightened|worried).*shouting/, 'yelling in panic, fast and breathless', 'hét lên hoảng hốt, gấp và hụt hơi'], [/shouting.*excited|excited.*shouting/, 'shouting with joy, bright and breathless', 'reo lên vì mừng, sáng giọng, hụt hơi'], [/angry.*(?:speaking slowly|clenched)|(?:speaking slowly|clenched).*angry/, 'holding fury in, jaw tight, biting off each word slowly', 'ghìm cơn giận, siết hàm, nhả từng chữ một'], [/speaking very softly.*threatening|threatening.*speaking very softly/, 'dangerously quiet, slow, meaning every word', 'nhỏ và chậm một cách đáng sợ, từng chữ đều là thật'], [/whispering.*(?:tender|seductive)|(?:tender|seductive).*whispering/, 'whispering right at the ear, warm breath, slow', 'thì thầm sát tai, hơi thở ấm, chậm']];
  const STAGE_KEYS = [...STAGE.map((x, i) => ({ k: x[0], i })), ...STAGE_HOW.map((x, j) => ({ k: x[0], j })), { k: 'smiling while speaking', smile: 1 }].sort((a, b) => b.k.length - a.k.length);
  const stageHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
  function stageOne(cue, seed, vi) {
    let t = cue.trim(), deg = ''; const got = []; while (t) { t = t.replace(/^,\s*/, ''); const d = t.match(/^(extremely|very|slightly)\s+(?!fast\b)/); if (d && !STAGE_KEYS.some(q => t.startsWith(q.k))) { deg = deg || d[1]; t = t.slice(d[0].length); } const f = STAGE_KEYS.find(q => t.startsWith(q.k) && (t.length === q.k.length || t[q.k.length] === ',')); if (!f) return ''; got.push(f); t = t.slice(f.k.length).trim(); }
    if (!got.length) return ''; const mix = STAGE_MIX.find(m => m[0].test(cue)), mood = got.find(x => x.i != null), hows = got.filter(x => x.j != null), smile = got.some(x => x.smile); if (!mood && !mix) return '';
    const n = vi ? 2 : 1, main = mix ? mix[vi ? 2 : 1] : (l => l[seed % l.length])(STAGE[mood.i][n]), ways = hows.filter(x => !(mix && mix[0].source.includes(STAGE_HOW[x.j][0].split(',')[0]))).slice(0, 2).map(x => STAGE_HOW[x.j][n]);
    const out = [main, ...ways.filter(w => !(/mumbl|lầm bầm/.test(w) && /mumbl|lầm bầm/.test(main)))]; if (smile && !mix && !/smil|laugh|cười/.test(main)) out.push(vi ? 'thoáng cười' : 'a smile in the voice'); if (deg === 'extremely') out.push(vi ? 'rất mạnh' : 'at full intensity'); else if (deg === 'slightly') out.push(vi ? 'chỉ thoáng thôi' : 'only a hint of it'); return out.join(', ');
  }
  function stage(text, lang) {
    if (!cfg.feel || !text.includes('[')) return text; const vi = (lang === 'vi' || (!lang && rxViet.test(text))) && (cfg.viCue || 'vi') === 'vi';
    return text.replace(/\[([^\]]+)\]([^\[]*)/g, (m, c, after) => { if (SOUND.test(c) || rxViet.test(c)) return m; const y = stageOne(c, stageHash(after), vi); return y ? `[${y}]${after}` : m; });
  }
  function viCues(x) {
    const how = cfg.viCue || 'vi'; if (how === 'en') return x; if (how === 'no') return x.replace(/\s*\[[^\]]*\]\s*/g, ' ').trim();
    return x.replace(/\[([^\]]*)\]/g, (m, c) => {
      if (rxViet.test(c)) return m; const e = c.toLowerCase(); if (SOUND.test(e)) { const f = VI_SND.find(q => q[0].test(e)); return f ? `[${f[1]}]` : m; }
      const mood = VI_MOOD.find(q => q[0].test(e))?.[1], way = VI_HOW.find(q => q[0].test(e))?.[1], out = [mood, way].filter(Boolean); return out.length ? `[${out.join(', ')}]` : '';
    }).replace(/ {2,}/g, ' ').trim();
  }
  const isVN = id => /^vn:/.test(id || ''), isCT = id => /^ct:/.test(id || ''), isXS = id => /^(?:el|iw|mm):/.test(id || ''), isExt = id => /^(?:vn|ct|el|iw|mm):/.test(id || ''), RX_EL = /elevenlabs\.io\/[^\s,]*[?&]voiceId=([A-Za-z0-9]{16,40})/i, RX_MM = /mimo\.xiaomi\.com\/\?voice=([a-z0-9-]{2,60})/, RX_IW = /inworld\.ai\/[^\s,]*[?&]voice=([^\s,&|\]]{1,300})/i, RX_CT = /cartesia\.ai\/voices\/([0-9a-f]{8}-[0-9a-f-]{27})/i, RX_VN = /vieneu\.io\/giong-doc\/([a-z0-9-]{2,60})/i;
  const linkOf = id => /^mm:/.test(id) ? 'https://mimo.xiaomi.com/?voice=' + id.slice(3) : /^el:/.test(id) ? 'https://elevenlabs.io/app/voice-library?voiceId=' + id.slice(3) : /^iw:/.test(id) ? 'https://platform.inworld.ai/?voice=' + encodeURIComponent(id.slice(3)) : isCT(id) ? 'https://play.cartesia.ai/voices/' + id.slice(3) : isVN(id) ? 'https://vieneu.io/giong-doc/' + id.slice(3) : 'https://fish.audio/m/' + id;
  const unesc = x => { try { return decodeURIComponent(x); } catch { return x; } };
  const voiceId = s => RX_MM.test(s) ? 'mm:' + String(s).match(RX_MM)[1] : RX_EL.test(s) ? 'el:' + String(s).match(RX_EL)[1] : RX_IW.test(s) ? 'iw:' + unesc(String(s).match(RX_IW)[1]) : RX_CT.test(s) ? 'ct:' + String(s).match(RX_CT)[1].toLowerCase() : RX_VN.test(s) ? 'vn:' + String(s).match(RX_VN)[1].toLowerCase() : (String(s).match(RX_VOICE) || String(s).trim().match(/^([0-9a-f]{32})$/i) || [])[1]?.toLowerCase() || '';
  const norm = s => s.normalize('NFC').toLowerCase().trim();
  const RX_TAG = /\[\s*gi[oọ]ng\s*:\s*([^|\]\n]{1,80})\|\s*(zh|ja|ko|en|ru|fr|de|vi)\s*(?:\|\s*([^\]\n]*))?\]/gi;
  const parseAlts = (links, max) => (links || '').split(',').map(x => { const g = (x.match(/\s\((nam|nữ)\)\s*$/i) || [])[1]?.toLowerCase(), y = g ? x.replace(/\s\([^()]*\)\s*$/, '') : x; return { id: voiceId(y) || voiceId(y.trim().split(' ')[0]), name: cleanName(y.trim().split(/\s+/).slice(1).join(' ')), ...(g ? { g: g === 'nam' ? 'm' : 'f' } : {}) }; }).filter(x => x.id).slice(0, max);
  function parseTags(s) {
    const out = []; if (!s || !/\[\s*gi/i.test(s)) return out; let m; RX_TAG.lastIndex = 0; s = s.normalize('NFC');
    while ((m = RX_TAG.exec(s)) && out.length < 30) { const names = m[1].split('/').map(tidy).filter(Boolean).slice(0, 5); const [links, st] = (m[3] || '').split('|'), alts = parseAlts(links, 8); if (names.length) out.push({ names, lang: m[2].toLowerCase(), id: alts[0]?.id || '', alts, style: cleanStyle(st) }); }
    return out;
  }
  const STYLES = { '': 'Tự động theo prompt', 'gentle, tender': 'Dịu dàng', 'cold, restrained': 'Lạnh, kiệm lời', 'soft, clingy, slightly spoiled': 'Hay làm nũng', 'playful, teasing': 'Tinh nghịch', 'low, calm and mature': 'Trầm, chững chạc', 'shy, soft-spoken': 'Nhút nhát', 'energetic, bright': 'Năng động', 'arrogant, confident': 'Kiêu ngạo', 'gruff outside, caring underneath': 'Ngoài cứng trong mềm', 'blunt, rough': 'Cộc cằn', 'intense, possessive': 'Chiếm hữu', 'quiet, melancholic': 'Trầm buồn', 'soft, dangerous': 'Êm dịu mà nguy hiểm', 'careless, rebellious': 'Bất cần', 'breathy, dreamy': 'Mộng mơ', 'innocent, open': 'Ngây thơ', 'aged, wise': 'Già dặn, minh triết', 'drained, numb': 'Kiệt sức, tê liệt', 'tense, anxious': 'Lo âu', 'low, sultry': 'Quyến rũ', 'sharp, feisty': 'Đanh đá', 'firm, strict': 'Nghiêm khắc', 'polished, noble': 'Quý phái, chính trực', 'lazy, drowsy': 'Lười biếng' };
  const STYLE_TYPE = { 'gentle, tender': 'gentle', 'cold, restrained': 'cold', 'soft, clingy': 'clingy', 'playful, teasing': 'playful', 'low, calm and mature': 'calm', 'shy, soft-spoken': 'shy', 'energetic, bright': 'energetic', 'arrogant, confident': 'arrogant', 'gruff outside, caring underneath': 'tsun', 'blunt, rough': 'gruff', 'intense, possessive': 'obsess', 'quiet, melancholic': 'gloomy', 'soft, dangerous': 'manip', 'careless, rebellious': 'rebel', 'breathy, dreamy': 'dreamy', 'innocent, open': 'naive', 'aged, wise': 'elder', 'drained, numb': 'numb', 'tense, anxious': 'anxious', 'low, sultry': 'sultry', 'sharp, feisty': 'fiery', 'firm, strict': 'strict', 'polished, noble': 'noble', 'lazy, drowsy': 'lazy' };
  const cleanStyle = x => tidy(String(x || '').replace(/[^a-z ,'-]/gi, ' ')).slice(0, 120);
  const tagOf = v => `[giọng: ${v.names.join(' / ')} | ${v.lang}${altsOf(v).length ? ' | ' + [...altsOf(v)].sort((a, b) => (b.id === v.id) - (a.id === v.id)).map(a => `${linkOf(a.id)}${a.name ? ' ' + a.name : ''}${GEN[a.g] ? ` (${GEN[a.g].toLowerCase()})` : ''}`).join(', ') : v.style ? ' | ' : ''}${v.style ? ' | ' + v.style : ''}]`;
  // Giọng creator ghi trong prompt được nhận tự động; giọng người dùng tự sửa thì giữ nguyên
  // Nhân vật người dùng đã xóa thì không tự thêm lại từ prompt: { idChat: [tên] }
  let dels = load('dels', {});
  const same = (x, y) => x.some(a => y.some(b => norm(a) === norm(b)));
  function setDel(names, on) { dels = load('dels', {}); const x = (dels[cid] || []).filter(n => !same([n], names)); if (on) x.push(...names); if (x.length) dels[cid] = x.slice(-40); else delete dels[cid]; for (const k of Object.keys(dels).slice(0, -120)) delete dels[k]; save('dels', dels); }
  function mergeTags(list) {
    const cur = voices().slice(), before = JSON.stringify(cur);
    for (const v of dedupe(list)) {
      if (same(v.names, dels[cid] || [])) continue; const i = cur.findIndex(c => same(c.names, v.names));
      if (i < 0) cur.push({ ...v, src: 'prompt' });
      else if (cur[i].src === 'prompt') cur[i] = { ...v, src: 'prompt' };
      else if (cur[i].src === 'me') { const add = altsOf(v).filter(a => !altsOf(cur[i]).some(b => b.id === a.id) && !(cur[i].gone || []).includes(a.id)); if (add.length && altsOf(cur[i]).length < 12) cur[i] = { ...cur[i], alts: altsOf(cur[i]).concat(add).slice(0, 12) }; }
    }
    if (JSON.stringify(dedupe(cur)) === before) return 0;       // không đổi gì thì không ghi, không vẽ lại
    setVoices(cur); if (view === 'home') renderSheet(); return 1;
  }
  const NAMES = new Map(), nameRx = n => { let x = NAMES.get(n); if (!x) { const e = norm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); NAMES.set(n, x = rxCJK.test(n) ? new RegExp(e, 'u') : new RegExp(`(?<![\\p{L}\\d])${e}(?![\\p{L}\\d])`, 'u')); } return x; };
  const SPOKE = /^[\s,–—-]*[^.!?…:]{0,45}?(?<!\p{L})(?:nói|hỏi|đáp|gọi|bảo|kêu|thì thầm|thì thào|lẩm bẩm|hét|gào|quát|gằn|thốt|cất (?:tiếng|giọng)|lên tiếng|trả lời|cười|thở dài|khóc|nghẹn|rên|said|asked|whispered)(?!\p{L})/iu;
  /* ---------- Ai đang nói ----------
     Đọc cả lượt theo thứ tự. Bằng chứng rõ xét trước: "Tên:", chủ ngữ của câu dẫn (kể cả anh, cô, hắn), hành động ngay sau câu thoại.
     Câu trống lời dẫn thì xét mạch đối đáp. Không có gì chắc thì trả về null để dùng cách đoán cũ. */
  const NOTW = '(?!\\p{L})', P_F = new RegExp('^(?:cô ấy|cô ta|cô nàng|cô gái|cô bé|cô|nàng ta|nàng|ả ta|ả|chị ấy|chị ta|chị|thiếu nữ|người phụ nữ|người con gái|bà ta|bà|she)' + NOTW, 'iu'),
    P_M = new RegExp('^(?:anh ấy|anh ta|anh chàng|anh|hắn ta|hắn|gã ta|gã|chàng trai|chàng|cậu ấy|cậu ta|cậu bé|cậu|thiếu niên|người đàn ông|người con trai|nam nhân|nam tử|ông ta|ông|lão|y|he)' + NOTW, 'iu'),
    P_YOU = new RegExp('^(?:em|bạn|user|you)' + NOTW, 'iu'), P_ME = new RegExp('^(?:tôi|tớ|mình|ta|i)' + NOTW, 'iu'),
    KIN = '(?:mẹ|bố|cha|bà nội|ông nội|bà ngoại|ông ngoại|dì|thím|mợ)(?: (?:của )?(?:anh|cô|em|hắn|nàng|chàng|cậu|tôi|\\p{Lu}\\p{L}*(?: \\p{Lu}\\p{L}*){0,3}))?',
    JOB = '(?:(?:một|hai|vài|mấy|đám|tên|gã|người|vị|cô|anh|cậu|ông|bà|chị|nữ|nam) ){0,2}(?:(?:nhân viên|người|bồi bàn|quản lý|chủ)(?: (?:phục vụ|bán hàng|lễ tân|pha chế|giao hàng|quán|tiệm|cửa hàng|khách sạn))|phục vụ|lễ tân|bồi bàn|nhân viên|tài xế|quản gia|trợ lý|thư ký|y tá|hộ lý|vệ sĩ|bảo vệ|lính gác|binh sĩ|thị vệ|thái giám|cung nữ|nha hoàn|tỳ nữ|thuộc hạ|đàn em|gia nhân|người hầu|hàng xóm|bà lão|ông lão|bà cụ|ông cụ|người qua đường|người dẫn chương trình)',
    ROLE = new RegExp('^(' + KIN + '|' + JOB + ')' + NOTW, 'iu'), R_F = /^(?:mẹ|bà|dì|thím|mợ|cô|chị|nữ|y tá|cung nữ|nha hoàn|tỳ nữ)/iu, R_M = /^(?:bố|cha|ông|anh|gã|tên|cậu|nam|tài xế|quản gia|vệ sĩ|lính|binh|thị vệ|thái giám)/iu,
    LINK = /^(?:(?:rồi|và|nhưng|còn|thì|sau đó|lúc này|lúc đó|khi đó|cuối cùng|bỗng|đột nhiên|bất ngờ|chợt|lập tức|ngay sau đó|một lúc sau|hồi lâu|chỉ thấy|chỉ nghe|nghe vậy|thấy vậy|thế là|then|and|but)\s+)+/iu,
    PART = /^(?:(?:giọng(?: nói)?|chất giọng|tiếng|lời|ánh mắt|đôi mắt|đuôi mắt|mắt|đôi môi|khóe môi|môi|bàn tay|ngón tay|tay|đầu ngón tay|gương mặt|khuôn mặt|sắc mặt|vẻ mặt|mặt|nụ cười|yết hầu|bờ vai|vai|hàng mi|lông mày|chân mày|hơi thở|cổ họng)(?: (?:nói|cười|thở|trầm|khàn|lạnh|ấm|nhẹ|run|thon|dài|khàn khàn|trầm thấp|lạnh lùng|dịu dàng))*(?: của)?\s+)/iu,
    NAMED = /^((?:\p{Lu}\p{L}*)(?:\s\p{Lu}\p{L}*){0,3})(?=\s+\p{Ll}|\s*$)/u, COMMON = /^(?:anh|cô|em|hắn|nàng|chàng|cậu|chị|ông|bà|gã|rồi|và|nhưng|khẽ|vẫn|chỉ|không|đúng|sau|khi|lúc|nghe|thấy|giọng|tiếng|cuối|bên|trong|ngoài|trước|một|hai|cả|nói|cười|hỏi|đáp|thì|lại|vừa|đang|đã|sẽ|còn|nếu|vì|bỗng|chợt|ngay|như|có|là|với|từ|đến|trên|dưới|the|then|but|and)$/iu;
  let loans = load('loans', {}), gens = load('gens', {}); const guestAt = new Map(), WHO = new WeakMap();
  /* Giọng nam hay nữ: lấy từ giọng đã chọn, chưa có thì xem truyện gọi người đó là anh hay cô */
  function genders(vs, text) {
    return vs.map(v => {
      const g = altsOf(v).find(a => a.id === v.id)?.g || gens[v.id] || ''; if (GEN[g]) return g; let m = 0, f = 0;
      for (const n of v.names) { const at = new RegExp(`(?<![\\p{L}\\d])${norm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])[^.!?\\n]{0,90}[.!?,]\\s*(\\p{L}+(?: \\p{L}+)?)`, 'giu'); let x; while ((x = at.exec(text))) { if (P_F.test(x[1])) f++; else if (P_M.test(x[1])) m++; } }
      return f > m * 2 ? 'f' : m > f * 2 ? 'm' : '';
    });
  }
  /* Giọng Fish chưa rõ nam nữ thì hỏi Fish một lần rồi nhớ */
  async function askGens(vs) { for (const v of vs) { if (!key || !v.id || isExt(v.id) || gens[v.id] !== undefined || altsOf(v).find(a => a.id === v.id)?.g || asked.has('g' + v.id)) continue; asked.add('g' + v.id); try { const g = genOf((await get('https://api.fish.audio/model/' + v.id, { Authorization: 'Bearer ' + key }, 'json')).tags); gens = { ...load('gens', {}), [v.id]: g }; save('gens', gens); } catch {} } }
  /* Người chưa được gán giọng: mượn một giọng Yêu thích hoặc giọng đã dùng ở chat khác, nhớ lại để lần sau vẫn đúng giọng đó */
  function guest(name, g, lang) {
    const vs = voices(), all = vs.find(v => v.names[0] === ALL); if (all) return all; if (cfg.guest === false) return null;
    const k = [cid, norm(name), lang].join('|'); let id = loans[k]; if (id === undefined || vs.some(v => v.id === id) || (id && !useFish({ id }))) {
      const used = new Set([...vs.map(v => v.id), ...Object.entries(loans).filter(([x]) => x.startsWith(cid + '|')).map(([, y]) => y)]), seen = new Map();
      for (const f of favs) if (f.lang === lang) seen.set(f.id, f.g || ''); for (const c of Object.values(chats)) for (const v of c.voices || []) if (v.id && v.lang === lang && !seen.has(v.id)) seen.set(v.id, altsOf(v).find(a => a.id === v.id)?.g || gens[v.id] || '');
      const ok = [...seen].filter(([x, y]) => useFish({ id: x }) && !vs.some(v => v.id === x) && (!g || !y || y === g)), best = ok.filter(([x, y]) => !used.has(x) && (!g || y === g)), pool = best.length ? best : ok.filter(([x]) => !used.has(x)).length ? ok.filter(([x]) => !used.has(x)) : ok;
      if (!pool.length) return phoneVoice(lang) ? keepGuest(k, name, lang, '') : null;
      id = pool[parseInt(atHash(norm(name)), 36) % pool.length][0]; loans = { ...load('loans', {}), [k]: id }; const ks = Object.keys(loans); for (const x of ks.slice(0, -400)) delete loans[x]; save('loans', loans);
    }
    return keepGuest(k, name, lang, id);
  }
  const keepGuest = (k, name, lang, id) => { const x = guestAt.get(k); if (x && x.id === id) return x; const v = { names: [name], lang, id, guest: true }; guestAt.set(k, v); return v; };
  function castLines(turn, lines, bs, vs) {
    const map = new Map(), full = bs.map(b => plain(b.str) + (b.who || []).map(w => '\n' + whoName(w.t)).join('')).join('\n'), ts = turns(), k0 = ts.indexOf(turn); let back = ''; for (let k = k0 - 1; k >= 0 && k > k0 - 6; k--) back = ts[k].textContent.slice(-6000) + '\n' + back;
    const text = back + '\n' + full, low = norm(text), named = vs.filter(v => v.names[0] !== ALL), seen = named.filter(v => v.names.some(n => nameRx(n).test(low))); if (!seen.length) return map;
    const allSeen = seen.length === named.length, gs = genders(named, text), gOf = v => gs[named.indexOf(v)] || ''; let recent = [], prev = null, prevSaid = null, prevBi = -9;
    const touch = v => { recent = [v, ...recent.filter(x => x !== v)].slice(0, 6); }, byName = t => { const n = norm(t); let b = null, at = Infinity, len = 0; for (const v of named) for (const y of v.names) { const m = nameRx(y).exec(n); if (m && (m.index < at || (m.index === at && y.length > len))) { b = v; at = m.index; len = y.length; } } return b && { v: b, at }; };
    /* Ai có mặt trong lượt này: được nhắc tên, hoặc là người nữ (nam) duy nhất mà truyện có gọi cô (anh) */
    const now = norm(full), HE = /(?<!\p{L})(?:cô|nàng|ả)(?!\p{L})/u, HIM = /(?<!\p{L})(?:anh|hắn|gã|chàng|y)(?!\p{L})/u, here = named.filter(v => v.names.some(n => nameRx(n).test(now)) || (gOf(v) && named.filter(q => gOf(q) === gOf(v)).length === 1 && (gOf(v) === 'f' ? HE : HIM).test(now)));
    /* Ghi nhớ những ai vừa được nhắc tới, theo thứ tự trong truyện */
    const scan = t => { const n = norm(t), l = []; for (const v of named) { let at = -1; for (const y of v.names) { const r = new RegExp(nameRx(y).source, 'gu'); let m; while ((m = r.exec(n))) at = Math.max(at, m.index); } if (at >= 0) l.push([at, v]); } l.sort((a, b) => a[0] - b[0]).forEach(([, v]) => touch(v)); };
    const byGen = g => { const fit = named.filter(v => gOf(v) === g), dim = named.filter(v => !gOf(v)); if (fit.length === 1 && !dim.length) return { v: fit[0] }; const l = fit.length ? fit : dim; if (l.length === 1) return { v: l[0] }; if (l.length) { const v = recent.find(x => l.includes(x)); return v ? { v } : null; } return allSeen ? { guest: g === 'f' ? 'Cô gái' : 'Người đàn ông', g, pro: true } : null; };
    /* Ai đứng đầu một vế câu */
    const head = c => {
      c = c.trim().replace(LINK, '').replace(PART, '').trim(); if (!c) return null; const n = byName(c); if (n && n.at === 0) return { v: n.v };
      if (/^(?:anh|chị|em) (?:trai|gái)(?!\p{L})/iu.test(c)) return null; const r = c.match(ROLE); if (r) return { guest: tidy(r[1][0].toUpperCase() + r[1].slice(1)).replace(/(\p{Lu}\p{L}*(?: \p{Lu}\p{L}*)+)(?: \p{Ll}+)+$/u, '$1'), g: R_F.test(r[1]) ? 'f' : R_M.test(r[1]) ? 'm' : '', role: true };
      if (P_F.test(c)) return byGen('f'); if (P_M.test(c)) return byGen('m'); if (P_YOU.test(c)) return { guest: 'Bạn', g: '', you: true }; if (P_ME.test(c)) return { me: true };
      const m = c.match(NAMED); if (m) { const w = m[1].split(' '); while (w.length && COMMON.test(w[0])) w.shift(); const nm = w.join(' '); if (!nm) return null; const inn = named.find(v => v.names.some(y => { const p = norm(y).split(/\s+/); return w.every(z => p.includes(norm(z))); })); if (inn && (w.length > 1 || !named.some(v => v !== inn && v.names.some(y => norm(y).split(/\s+/).includes(norm(nm)))))) return { v: inn };
        if (w.length > 1 || new RegExp(`\\p{Ll}[ ,]+${nm}(?!\\p{L})`, 'u').test(text)) return { guest: nm, g: '', name: true }; }
      return null;
    };
    const subj = s => { const cs = s.split(/[,;–—]|\s-\s/); for (let i = cs.length - 1; i >= 0; i--) { const x = head(cs[i]); if (x) return x; } const n = byName(s); return n && { v: n.v }; };
    const ends = t => t.split(/(?<=[.!?…。！？])\s+/).filter(x => /\p{L}/u.test(x));
    const lead = t => { const l = ends(t); for (let i = l.length - 1; i >= 0 && i >= l.length - 4; i--) { const x = subj(l[i]); if (x) return { ...x, near: i === l.length - 1 }; } return null; };
    const settle = (x, l, said) => {
      if (!x || x.me) return null; if (x.v) return x.v; if (!allSeen && !x.role) return null; if ((x.you || x.pro) && !said) return null; if (l.lang === 'vi') return null;
      return guest(x.guest, x.g, langOf(l, null));
    };
    let bi = 0;
    lines.forEach((l, i) => {
      const p = lines[i - 1], same = p && p.bi === l.bi, seg = plain(bs[l.bi] ? (same ? bs[l.bi].str.slice(p.b, l.a) : bs[l.bi].str.slice(0, l.a)) : l.before), af = plain(l.after).slice(0, 110);
      for (; bi < l.bi; bi++) scan(plain(bs[bi].str)); scan(seg);
      let v = l.who ? whoIs(l.who, named) : null, sure = true; if (l.who && !v) { const nm = whoName(l.who); v = settle({ guest: nm, g: whoSex(l.who) || (R_F.test(nm) ? 'f' : R_M.test(nm) ? 'm' : ''), role: ROLE.test(nm) || !!whoSex(l.who) }, l, true); } const open = /[:：,]\s*$/.test(seg), tag = seg.match(/(?:^|[.!?…\n]\s*)([^.!?…,;:：\n]{1,40}?)\s*[:：]\s*$/), x0 = /\p{L}/u.test(seg) ? lead(seg) : null, afHead = !open && ends(af)[0] ? head(ends(af)[0].split(/[,;–—]/)[0]) : null, afSaid = !open && SPOKE.test(af);
      if (!v && tag) { const t = norm(tag[1]), y = named.find(q => q.names.some(n => t === norm(n))); if (y) v = y; }
      if (!v && afSaid && afHead) v = settle(afHead, l, true);
      if (!v && afSaid) { const n = byName(af.match(SPOKE)[0]); if (n) v = n.v; }
      if (!v && x0) v = settle(x0, l, open);
      if (!v && afHead && !(x0 && x0.me)) v = settle(afHead, l, false);
      if (!v && !(x0 && x0.me)) {
        sure = false; const k = !rxKana.test(l.text) && !rxHangul.test(l.text) && rxCJK.test(l.text) && named.some(q => q.lang === 'zh') && named.some(q => q.lang === 'ja') ? '' : langOf(l, null), able = named.filter(q => q.lang === k), one = able.length === 1 && named.length > 1 ? able[0] : null;
        if (one) v = one; else if (l.peer) v = null;
        else if (same) v = prev;
        else if (p && prev && l.bi - prevBi <= 3) {
          /* Đoạn ngay trước có lời thoại: đổi người. Giữa hai câu có người khác nói tiếng Việt thì trả lời lại là người cũ. */
          const mid = bs.slice(prevBi + 1, l.bi).map(b => b.str).join('\n'), tail = bs[prevBi].str.slice(p.b), other = (mid + tail).match(QUOTES)?.some(q => /\p{L}{2}/u.test(q.replace(/[（(][^（()）]*[）)]/g, ''))), nar = lead(plain(mid));
          if (nar && nar.v) v = nar.v; else if (other || /\p{L}{2}/u.test(plain(mid))) v = prev; else { const near = prevSaid && prevSaid !== prev ? prevSaid : here.length === 2 && here.includes(prev) ? here.find(q => q !== prev) : null; v = near || null; }
        } else { let q = ''; for (let j = l.bi - 1; j >= 0 && j >= l.bi - 2 && !q.trim(); j--) q = plain(bs[j].str); const y = q && q.length < 400 && lead(q); v = y ? settle(y, l, false) : null; }
      }
      if (v) { map.set(l, v); if (v !== prev) prevSaid = prev; prev = v; if (!v.guest) touch(v); } else { prevSaid = prev; prev = null; } prevBi = l.bi; if (!v && sure) sure = false;
      scan(af);
    });
    return map;
  }
  /* Người nói của một câu. Trang vẽ lại giữa chừng thì câu đang đọc vẫn giữ người đã nhận ra. */
  function voiceOf(l) {
    if (l.tale) return null; const vs = voices(); if (!vs.length || !l.turn || cfg.smart === false) return voiceOld(l);
    const c = cache.get(l.turn); if (!c || !c.lines.includes(l)) { if (l.said) { const v = l.said.guest ? l.said : vs.find(v => same(v.names, l.said.names)); if (v) return v; } return voiceOld(l); }
    const sig = vs.map(v => v.names.join('/') + v.id + v.lang).join('|') + cfg.guest + Object.keys(gens).length + lineSig(c.lines); let w = WHO.get(c);
    if (!w || w.sig !== sig) { WHO.set(c, w = { sig, m: new Map() }); try { w.m = castLines(l.turn, c.lines, c.bs || [], vs); } catch (e) { console.warn(NAME, 'chưa nhận ra người nói', e); } askGens(vs); }
    const v = w.m.get(l) || voiceOld(l); if (v) l.said = v; return v;
  }
  const lineSig = ls => ls.reduce((a, l) => a + (l.peer || '') + (l.lang || ''), '');
  function voiceOld(l) {
    if (l.tale) return null;
    const vs = voices(); if (!vs.length) return null; const byTag = l.who && whoIs(l.who, vs); if (byTag) return byTag;
    /* Tên phải đứng thành từ riêng: "An" không được khớp vào "Anh". Trong một câu dẫn, người nhắc tới trước là chủ ngữ nên được ưu tiên */
    const find = t => { let best = null, bp = Infinity; t = norm(t); for (const v of vs) for (const n of v.names) { const m = nameRx(n).exec(t); if (m && m.index < bp) { bp = m.index; best = v; } } return best; };
    const last = t => { const x = t.split(/(?<=[.!?…。！？])\s+/).filter(y => y.trim()); for (let i = x.length - 1; i >= 0; i--) { const v = find(x[i]); if (v) return v; } return null; };
    const bf = plain(l.before), af = plain(l.after).slice(0, 90), tag = bf.match(/(?:^|[.!?…,;\s])([^.!?…,;:：]{1,40}?)\s*[:：]\s*$/);
    if (tag) { const t = norm(tag[1]); for (const v of vs) if (v.names.some(n => t === norm(n))) return v; }
    if (!/[:：,]\s*$/.test(bf)) { const m = af.match(SPOKE), v = m && find(m[0]); if (v) return v; }       // "..." Mina hỏi.
    let near = last(bf) || find(af); if (near) return near; near = l.prev.length < 220 && last(plain(l.prev));
    // Đoạn trước nhắc người nói tiếng Việt mà câu này là ngoại ngữ thì là lời của người kia
    if (near && l.lang !== 'vi' && near.lang === 'vi') { const k = langOf(l, null); near = vs.find(v => v.lang === k) || near; }
    return near || (l.peer && find(l.peer)) || (l.lang === 'vi' && vs.find(v => v.lang === 'vi')) || vs.find(v => v.names[0] === ALL) || vs[0];
  }
  function langOf(l, v) {
    if (l.lang) return l.lang;
    if (rxCyr.test(l.text) && !rxCJK.test(l.text)) return 'ru';
    if (rxHangul.test(l.text)) return 'ko';
    if (rxKana.test(l.text)) return 'ja';
    if (rxZh.test(l.text)) return 'zh';
    if (v && (v.lang === 'zh' || v.lang === 'ja')) return v.lang;
    return linesOf(l.turn).some(x => rxKana.test(x.text)) ? 'ja' : 'zh';
  }

  /* ---------- Kho âm thanh đã tạo ---------- */
  let dbp = null, dbDown = 0; const mem = new Map(), owed = new Map();   // owed: tiếng chưa ghi được vào kho, giữ tạm để ghi lại
  /* Để máy vài tiếng, trình duyệt có thể tự ngắt kết nối tới kho. Ngắt thì mở lại, không coi như kho trống. */
  const db = () => {
    if (dbp) return dbp; if (Date.now() < dbDown) return Promise.resolve(null);
    const p = dbp = new Promise(r => {
      let over = false; const end = d => { if (over) { try { d?.close(); } catch {} return; } over = true; clearTimeout(t); r(d); }, t = setTimeout(() => end(null), 4000);
      try { const q = indexedDB.open('ggdoc', 1); q.onupgradeneeded = () => q.result.createObjectStore('a'); q.onsuccess = () => { const d = q.result, gone = () => { if (dbp === p) dbp = null; }; d.onclose = gone; d.onversionchange = () => { d.close(); gone(); }; end(d); }; q.onerror = () => end(null); } catch { end(null); }
    });
    p.then(d => { if (d) return; if (dbp === p) dbp = null; dbDown = Date.now() + 15000; }); return p;
  };
  const idb = async (mode, fn) => {
    for (let n = 0; n < 2; n++) {
      const p = db(), d = await p; if (!d) return null; let t = 0;
      try { return await new Promise((r, no) => { t = setTimeout(() => no(new Error('kho không trả lời')), 5000); const tx = d.transaction('a', mode), q = fn(tx.objectStore('a')); if (mode === 'readonly') q.onsuccess = () => r(q.result); else tx.oncomplete = () => r(q.result); q.onerror = () => no(q.error); tx.onabort = () => no(tx.error || q.error); }); }
      catch (e) { if (/Quota|Data|Constraint|NotFound/.test(e?.name || '')) return null; if (dbp === p) dbp = null; try { d.close(); } catch {} } finally { clearTimeout(t); }
    }
    return null;
  };
  /* Mỗi lần đổi giọng hay yêu thích thì ghi thêm một bản vào đây. Kho chính mất (gỡ tool cài lại, đổi tên tool) thì lấy lại từ bản này. */
  const KP = 'keep|'; deepKeep = (k, v) => { idb('readwrite', s => s.put({ b: null, v, t: 9e15 }, KP + k)); };
  setTimeout(async () => { for (const k of Object.keys(KEEP)) { const now = load(k, null); if (KEEP[k](now)) { deepKeep(k, now); if (!spare(k)) spare(k, { v: now, t: Date.now() }); continue; } if (spare(k)) continue; const o = await idb('readonly', s => s.get(KP + k)); if (o && KEEP[k](o.v)) { save(k, o.v); if (k === 'favs') favs = o.v; else chats = o.v; if (open && view === 'home') renderSheet(); } } }, 400);
  let memB = 0, askedKeep = false; const memPut = (k, buf) => { memB += buf.byteLength - (mem.get(k)?.byteLength || 0); mem.delete(k); mem.set(k, buf); while (mem.size > 12 && (memB > 24e6 || mem.size > 80)) { const x = mem.keys().next().value; memB -= mem.get(x).byteLength; mem.delete(x); } };
  const store = (k, o) => idb('readwrite', s => s.put(o, k));
  async function putClip(k, buf) {
    memPut(k, buf); const o = { b: buf, t: Date.now(), c: /^(?:fs|vs)\|/.test(k) ? '' : dlOwn.get(k) || cid };
    // Xin trình duyệt đừng tự dọn kho khi máy gần đầy. Firefox hỏi bằng hộp thoại nên bỏ qua.
    if (!askedKeep) { askedKeep = true; try { if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); } catch {} }
    let ok = await store(k, o); if (!ok) { await trim(true); ok = await store(k, o); } if (!ok) { owed.set(k, o); while (owed.size > 60) owed.delete(owed.keys().next().value); } else if (owed.size) payOwed();
    if (stock && view !== 'dl') stock = null; if (ok) await trim();
  }
  let paying = false; async function payOwed() { if (paying) return; paying = true; try { for (const [k, o] of [...owed]) { if (!owed.has(k)) continue; if (!(await store(k, o))) break; owed.delete(k); } } finally { paying = false; } }
  D.addEventListener('visibilitychange', () => { if (D.hidden) return; dbDown = 0; idb('readonly', s => s.count()).then(() => { if (owed.size) payOwed(); }); });
  // Đầy kho thì bỏ đoạn lâu không nghe nhất
  async function trim(force) {
    const isAt = k => /^at\|/.test(k), ks = await idb('readonly', s => s.getAllKeys()), n = ks ? ks.filter(k => !isAt(k)).length : 0; if (!n || (!force && n <= 1500)) return;
    const d = await db(), all = [], ats = []; if (!d) return; await new Promise(r => { try { const tx = d.transaction('a'), q = tx.objectStore('a').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return r(); if (c.value.t < 9e15) (isAt(c.key) ? ats : all).push([c.key, c.value.t]); c.continue(); }; q.onerror = tx.onabort = r; } catch { r(); } });
    all.sort((a, b) => a[1] - b[1]); const cut = all.slice(0, Math.min(150, Math.ceil(all.length / 5))), last = cut.length ? cut[cut.length - 1][1] : 0; for (const [x] of cut) await idb('readwrite', s => s.delete(x)); for (const [x, t] of ats) if (t < last) await idb('readwrite', s => s.delete(x));
  }
  const getClip = async k => {
    const m = mem.get(k) || owed.get(k)?.b; if (m) return m; const o = await Promise.race([idb('readonly', s => s.get(k)), new Promise(z => setTimeout(z, 8000))]); if (!o?.b) return null;
    if (Date.now() - o.t > 216e5 && o.t < 9e15) store(k, { ...o, t: Date.now() }); return o.b;
  };

  /* ---------- Nhớ câu nào đã đọc bằng đoạn tiếng nào ----------
     Tên đoạn tiếng gồm cả cách gộp câu và lời dặn cảm xúc, hai thứ này đổi theo tốc độ mạng và tính cách tool học được.
     Nên ghi lại đoạn đã phát cho từng câu: nghe lại là lấy đúng đoạn đó. Bạn đổi giọng, đổi kiểu diễn hay bấm tạo lại thì mới làm mới. */
  const atSig = v => [v.id, v.style || '', v.base || '', cfg.model, cfg.feel, cfg.act, cfg.viCue || 'vi', cfg.pers].join('~');
  const atHash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const atKey = (l, v) => 'at|' + atHash([atSig(v), l.i, tidy(l.before || '').slice(-60), l.text].join('\n')), atMem = new Map();
  function noteAt(ls, i, j, v, lang, texts, x = {}) {
    const r = { ks: texts.map(y => keyOf(y, lang, v.id)), tx: ls.slice(i, j + 1).map(l => l.text), text: j > i ? texts[0] : '', st: x.st || 0, rest: x.rest || [], w: x.w || null };
    for (let k = i; k <= j; k++) { const key = atKey(ls[k], v), o = { b: null, t: Date.now(), c: cid, at: { ...r, o: k - i } }; atMem.set(key, o.at); store(key, o); } while (atMem.size > 600) atMem.delete(atMem.keys().next().value);
  }
  async function recall(ls, i, end, v, lang) {
    if (!useFish(v) || !ls[i] || ls[i].tale) return null; const key = atKey(ls[i], v), r = atMem.get(key) || (await idb('readonly', s => s.get(key)))?.at; if (!r?.ks?.length) return null; atMem.set(key, r);
    const a = i - r.o, b = a + r.tx.length - 1; if (a < 0 || b > end || r.tx.some((x, k) => ls[a + k].text !== x || ls[a + k].tale)) return null;
    const bufs = []; for (const k of r.ks) { const z = await getClip(k); if (!z) return null; bufs.push(z); } return { i: a, j: b, v, lang, text: r.text, st: r.st, rest: r.rest, w: r.w, bufs };
  }
  async function forgetAt(l, v) { const key = atKey(l, v), r = atMem.get(key) || (await idb('readonly', s => s.get(key)))?.at; atMem.delete(key); await idb('readwrite', s => s.delete(key)); for (const k of r?.ks || []) await dropClip(k); }

  /* ---------- Gọi Fish ---------- */
  class FishErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
  const FISH_MSG = { 401: 'Khóa Fish không đúng hoặc đã bị xóa.', 402: 'Tài khoản Fish hết số dư.', 403: 'Fish không cho khóa này dùng giọng đó.', 400: 'Fish không nhận giọng này. Kiểm tra lại link giọng.', 404: 'Không tìm thấy giọng này trên Fish.', 429: 'Fish báo gọi quá nhiều, đang nghỉ một lát.', 0: 'Không kết nối được với Fish.' };
  /* Bộ đếm: chỉ đếm câu Fish thật sự tạo ra, nghe lại không tính. Giữ 30 ngày, chỉ lưu trong máy.
     { ngày: { n: ký tự, c: số câu, p: số byte tính tiền, lim: [{ n, t }] lúc bị chặn } } */
  const dayOf = (t = Date.now()) => { const d = new Date(t); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const usage = () => load('use', {});
  function track(f) { const u = usage(), k = dayOf(), d = u[k] ||= { n: 0, c: 0, p: 0, lim: [] }; f(d); for (const x of Object.keys(u).sort().slice(0, -30)) delete u[x]; save('use', u); if (open && (view === 'use' || (view === 'fish' && !keyBusy))) renderSheet(); }
  const countClip = (text, model) => track(d => { d.n += [...bare(text)].length; d.c++; if (model !== FREE) d.p += new TextEncoder().encode(text).length; });
  const countLimit = () => track(d => { const l = d.lim[d.lim.length - 1]; if (!l || l.n !== d.n) d.lim.push({ n: d.n, t: Date.now() }); d.lim = d.lim.slice(-5); });
  let rush = false;                          // câu đang được đợi: xin Fish trả sớm
  let fishRest = 0;                          // đang nghỉ tới lúc nào
  const jobs = new Map();
  let altNo = load('noalt', 0), altWins = 0;
  function request(text, lang, id, k, model, fast, sp = 1, tag, ctl) {
    const most = model === FREE ? Math.round(Math.min(narrow() || jammed() ? 95000 : 45000, Math.max(24000, usual() * 2.2))) : 45000;
    text = stage(text, lang); if (lang === 'vi' || (!lang && rxViet.test(text.replace(/\[[^\]]*\]/g, '')))) text = viCues(sayVi(text));
    const body = JSON.stringify({ text, reference_id: id || undefined, language: lang, format: 'mp3', mp3_bitrate: 128, chunk_length: 300, latency: fast && model !== FREE ? 'low' : 'balanced', normalize: true, ...(sp !== 1 ? { prosody: { speed: sp } } : {}) });
    const headers = { 'Authorization': 'Bearer ' + k, 'Content-Type': 'application/json', 'model': model };
    const url = 'https://api.fish.audio/v1/tts';
    const done = (st, buf, hd) => { if (st >= 200 && st < 300 && buf && buf.byteLength > 200) return new Uint8Array(buf).slice().buffer; if (st === 429 && /concurrency_exceeded/i.test(hd || '')) throw new FishErr(429.1, 'Đang gọi Fish nhiều câu cùng lúc, chờ vài giây.'); throw new FishErr(st, FISH_MSG[st] || (st >= 500 ? 'Máy chủ Fish đang bận.' : 'Fish trả về lỗi ' + st + '.')); };
    const direct = () => { const c = new AbortController(), t = setTimeout(() => c.abort(), most); if (ctl) ctl.kill = () => c.abort(); return fetch(url, { method: 'POST', headers, body, credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }).then(async r => { const b = await r.arrayBuffer(); if (r.ok && (/html|json|text/i.test(r.headers.get('content-type') || '') || [60, 123].includes(new Uint8Array(b)[0]))) throw new TypeError('không phải âm thanh'); return done(r.status, b, 'x: ' + (r.headers.get('x-fish-error-code') || '')); }).finally(() => clearTimeout(t)); };
    if (typeof GM_xmlhttpRequest === 'function' && ctl && Date.now() > altNo && (ctl.alt || altWins > 1 || Date.now() < appBad)) return direct().then(b => { altWins++; return b; }, e => { if (ctl.off || e instanceof FishErr) throw e; if (e?.name !== 'AbortError') { altNo = Date.now() + 864e5; save('noalt', altNo); } altWins = 0; return byApp(); });
    return byApp();
    function byApp() {
    if (typeof GM_xmlhttpRequest === 'function') return new Promise((res, rej) => { const h = gmx({ method: 'POST', url, headers, data: body, responseType: 'arraybuffer', timeout: most, onabort: () => rej(new FishErr(-8, 'Đã bỏ lượt này.')), anonymous: true, onload: r => { altWins = 0; toBuf(r.response).then(b => done(r.status, b, hdOf(r.responseHeaders))).then(res, rej); }, onerror: () => rej(new FishErr(0, FISH_MSG[0])), ontimeout: () => rej(new FishErr(0, 'Fish trả lời quá lâu.')) }); if (ctl) ctl.kill = () => { try { h?.abort?.(); } catch {} rej(new FishErr(-8, 'Đã bỏ lượt này.')); }; });
    const ac0 = new AbortController(); if (ctl) ctl.kill = () => ac0.abort(); setTimeout(() => ac0.abort(), most);
    return fetch(url, { method: 'POST', headers, body, credentials: 'omit', signal: ac0.signal }).then(async r => done(r.status, await r.arrayBuffer(), r.headers.get('x-fish-error-code')), () => { throw new FishErr(0, FISH_MSG[0]); });
    }
  }
  /* ---------- Gọi VieNeu (giọng Việt) ----------
     Không khóa: mỗi mạng 3.000 ký tự và 20 lần mỗi ngày, làm mới lúc 0 giờ. Có khóa riêng thì theo gói của khóa.
     Luôn chừa lại một lần gọi, vì VieNeu có thể chặn vài ngày nếu mạng nào cũng dùng cạn lượt liên tục. */
  let vkey = load('vkey', ''), vnRest = 0, vnWhy = 'VieNeu đang bận';
  const inTime = t => { const s = Math.max(1, Math.ceil((t - Date.now()) / 1000)); return s < 90 ? s + ' giây' : Math.ceil(s / 60) + ' phút'; }, vnSay = () => `${vnWhy}, dùng lại được sau ${inTime(vnRest)}`;
  // Mỗi lúc chỉ gọi VieNeu một câu, để khỏi chạm giới hạn mỗi phút
  let vnTail = Promise.resolve(); const vnTurn = f => { const p = vnTail.then(f, f); vnTail = p.catch(() => {}); return p; }, nap = ms => new Promise(z => setTimeout(z, ms));
  const vnDay = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10);
  const vnLeft = () => { const q = load('vq', {}); return q.day === vnDay() ? { c: q.c, r: q.r, block: q.block || 0 } : { c: 3000, r: 20, block: q.block || 0 }; };
  const vnSave = (c, r, block) => { const o = vnLeft(); save('vq', { day: vnDay(), c: c ?? o.c, r: r ?? o.r, block: block ?? o.block }); if (open && view === 'vn') renderSheet(); };
  let vnSeen = 0, vnAsk = null;
  function vnSync(max = 6e5) {
    if (vkey && !vkOut()) return Promise.resolve(); if (vnAsk) return vnAsk; if (Date.now() - vnSeen < max) return Promise.resolve();
    return vnAsk = within(get('https://api.vieneu.io/api/v1/free', {}, 'json'), 6000).then(x => { if (!x?.remaining) return; vnSeen = Date.now(); const end = Date.parse(x.reset_at) || 0; vnSave(+x.remaining.characters || 0, +x.remaining.requests || 0, x.sign_in_required ? end || Date.now() + 864e5 : 0); if (x.available === false) { vnRest = Date.now() + 18e5; vnWhy = 'VieNeu đang tắt phần miễn phí'; } }).catch(() => {}).finally(() => { vnAsk = null; });
  }
  // Khóa riêng hết lượt hôm nay thì tạm dùng phần miễn phí không khóa, tới giờ lại dùng khóa
  const vkOut = () => Date.now() < load('vkout', 0);
  // VieNeu chỉ hiểu vài tiếng động như cười, thở dài. Chỉ dẫn khác thì bỏ, chỉ đổi nhanh chậm
  function vnBody(text, sp = 1) {
    text = sayVi(text); const cue = (text.match(/\[([^\]]+)\]/g) || []).join(' '), speed = Math.round(Math.min(1.35, Math.max(.7, (cue ? phoneFeel(cue)[0] : 1) * sp)) * 100) / 100; let last = '';
    const input = text.replace(/\s*\[([^\]]*)\]\s*/g, (_, c) => { const t = /laugh|chuckl|giggl|cười/i.test(c) ? ' [cười] ' : /sigh|thở dài/i.test(c) ? ' [thở dài] ' : /throat|hắng/i.test(c) ? ' [hắng giọng] ' : ' '; if (t !== ' ' && t === last) return ' '; if (t !== ' ') last = t; return t; }).replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
    return { input, speed };
  }
  const VN_MSG = { 401: 'VieNeu không nhận khóa này.', 403: 'Khóa VieNeu hết lượt hoặc hết hạn.', 429: 'VieNeu đang đông, nghỉ một lát.', 0: 'Không kết nối được với VieNeu.' }, VN_OUT = 'VieNeu hết lượt miễn phí hôm nay';
  function vnClip(text, lang, id, sp) {
    if (lang !== 'vi' && lang !== 'en') return Promise.reject(new FishErr(-6, 'VieNeu chỉ đọc được tiếng Việt và tiếng Anh.'));
    const k = keyOf(text, lang, id, sp); return getClip(k).then(hit => {
      if (hit) return hit; if (jobs.has(k)) return jobs.get(k); if (vnRest - Date.now() > 12000) throw new FishErr(-6, vnSay() + '.');
      const { input, speed } = vnBody(text, sp), mine = vkOut() ? '' : vkey, n = [...input].length; let q = vnLeft();
      const go = () => { if (!mine && Date.now() < q.block) throw new FishErr(-7, 'VieNeu tạm ngưng lượt miễn phí của mạng này.'); if (!mine && (q.r <= 1 || q.c < n)) throw new FishErr(-7, VN_OUT + '.'); };
      const once = () => new Promise((res, rej) => {
        const done = (st, buf, hd) => {
          const num = x => { const m = (hd || '').match(new RegExp('x-free-' + x + '-remaining:\\s*(\\d+)', 'i')); return m ? +m[1] : null; };
          if (st >= 200 && st < 300 && buf?.byteLength > 200) { if (!mine) { const now = vnLeft(); vnSave(num('characters') ?? now.c - n, num('requests') ?? now.r - 1); } const b = new Uint8Array(buf).slice().buffer; putClip(k, b); return res(b); }
          let code = '', until = 0; try { const e = JSON.parse(new TextDecoder().decode(buf)); code = String(e.error?.code || e.code || ''); until = Date.parse(e.error?.reset_at || e.reset_at || e.error?.resetAt || e.resetAt || '') || 0; } catch {}
          if (st >= 200 && st < 300) { vnRest = Date.now() + 12e4; vnWhy = 'VieNeu đã trả lời nhưng app chạy tool không đưa được tiếng về'; return rej(new FishErr(-6, vnSay() + '.')); }
          if (/voice_not_found/.test(code) || st === 404) return rej(new FishErr(404, 'VieNeu không còn giọng này. Chọn giọng khác nhé.'));
          if (!mine && /free_quota_(?:exhausted|insufficient)/.test(code)) { if (/exhausted/.test(code)) vnSave(0, 0); return rej(new FishErr(-7, VN_OUT + '.')); }
          if (mine && /TRIAL_API_DAILY_LIMIT|GRANT_/i.test(code)) { const day = /DAILY/i.test(code) ? new Date(new Date(Date.now() + 252e5).setUTCHours(24, 0, 0, 0) - 252e5).getTime() : Date.now() + 6 * 36e5; save('vkout', day); if (open && view === 'vn') renderSheet(); return rej(Object.assign(new FishErr(-7, 'Khóa VieNeu hết lượt hôm nay.'), { swap: 1 })); }
          if (!mine && st === 403) { vnSave(0, 0, until || Date.now() + 864e5); return rej(new FishErr(-7, 'VieNeu tạm ngưng lượt miễn phí của mạng này.')); }
          const after = +((hd || '').match(/retry-after:\s*(\d+)/i) || [])[1] || 0, rest = (sec, m) => { vnRest = Date.now() + sec * 1000; vnWhy = m; };
          if (/shared/.test(code)) rest(after || 1800, 'VieNeu hết lượt miễn phí dùng chung');
          else if (/unavailable/.test(code)) rest(after || 1800, 'VieNeu đang tắt phần miễn phí');
          else if (st === 401 || st === 403) { rest(300, VN_MSG[st].replace(/\.$/, '')); return rej(new FishErr(-6, VN_MSG[st])); }
          else if (st === 429) rest(after || 60, 'VieNeu báo gọi quá nhanh');
          else if (st >= 500) { const e = new FishErr(-6, 'VieNeu đang quá đông, thử lại sau ít phút.'); e.again = Math.min(8, after || 2); return rej(e); }
          else return rej(new FishErr(-6, `VieNeu không nhận câu này, lỗi ${st}.`));
          rej(new FishErr(-6, vnSay() + '.'));
        }, lost = () => { const e = new FishErr(-6, VN_MSG[0]); e.again = 1.5; rej(e); };
        const url = 'https://api.vieneu.io/api/v1' + (mine ? '' : '/free') + '/audio/speech', headers = { 'Content-Type': 'application/json', ...(mine ? { Authorization: 'Bearer ' + mine } : {}) }, data = JSON.stringify({ model: 'vieneu-v4', input, voice: id.slice(3), response_format: 'mp3', speed });
        if (typeof GM_xmlhttpRequest === 'function') gmx({ method: 'POST', url, headers, data, responseType: 'arraybuffer', timeout: 60000, anonymous: true, onload: x => toBuf(x.response).then(b => done(x.status, b, hdOf(x.responseHeaders))).catch(lost), onerror: lost, ontimeout: lost });
        else fetch(url, { method: 'POST', headers, body: data, credentials: 'omit' }).then(async x => done(x.status, await x.arrayBuffer(), ''), lost);
      });
      // VieNeu bận hay rớt mạng thì tự thử lại hai lần rồi mới chịu thua
      const p = vnTurn(async () => {
        if (!mine) { if (Date.now() < q.block || q.r <= 1 || q.c < n) { await vnSync(6e4); q = vnLeft(); } else vnSync(18e5); go(); }
        for (let i = 0; ; i++) {
          const w = vnRest - Date.now(); if (w > 12000) throw new FishErr(-6, vnSay() + '.'); if (w > 0) await nap(w);
          const l = vnLeft(); if (!mine && (l.r <= 1 || l.c < n)) throw new FishErr(-7, VN_OUT + '.');
          try { return await once(); } catch (e) { if (!e.again || i > 1) { if (e.again) { vnRest = Date.now() + 20000; vnWhy = 'VieNeu đang quá đông'; } throw e; } extraAt = Date.now(); await nap(e.again * 1000); }
        }
      }).finally(() => jobs.delete(k));
      const p2 = p.catch(e => { if (e.swap) return vnClip(text, lang, id, sp); throw e; }); p2.catch(() => {}); jobs.set(k, p2); return p2;
    });
  }
  // Đoạn mẫu có sẵn trên trang giọng của VieNeu: nghe thử không tốn lượt
  async function vnSample(id) {
    const k = 'vs|' + id, hit = await getClip(k); if (hit) return hit; const page = new TextDecoder().decode(await get(linkOf(id).replace('//vieneu', '//www.vieneu'), {}, 'arraybuffer')), m = page.match(/\/api\/tts\/voices\/[\w-]+\/sample[^"'\s<\\]*/);
    if (!m) throw new Error('no sample'); const b = await get('https://www.vieneu.io' + m[0].replace(/&amp;/g, '&'), {}, 'arraybuffer'); if (b.byteLength < 500) throw new Error('empty'); putClip(k, b); return b;
  }
  let vnAll = null;
  const flat = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  async function vnVoices() {
    if (!vnAll) { let x; try { x = await get('https://api.vieneu.io/api/v1/voices?engine=v4', {}, 'json'); } catch (e) { throw new Error(!e || !e.code ? 'Safari chưa cho app script gọi tới VieNeu, hoặc mạng đang lỗi. Cho phép app trên Tất cả trang web, tải lại trang rồi thử lại. Trong lúc chờ, dùng giọng Việt ở thẻ Fish.' : 'VieNeu trả về lỗi ' + e.code + '. Đợi một lát rồi thử lại.'); }
      vnAll = (x.voices || []).filter(v => /^[a-z0-9-]{2,60}$/i.test(v.id)).map(v => { const raw = tidy(v.description || ''), rr = v.region || (/huế/i.test(raw) ? 'central' : ''), bits = raw.split(/\s*·\s*|\s*,\s*|\s+-\s+/).filter(x => x && !/^(?:giọng )?(?:nam|nữ|bắc|trung|miền (?:bắc|trung|nam))$/i.test(x)).join(', '), d = bits && bits[0].toUpperCase() + bits.slice(1), rg = { north: 'Miền Bắc', central: 'Miền Trung', south: 'Miền Nam' }[rr] || '', sex = /^(?:giọng )?nữ(?!\p{L})/iu.test(raw) ? 'f' : /^(?:giọng )?nam(?!\p{L})/iu.test(raw) ? 'm' : v.gender === 'female' ? 'f' : v.gender === 'male' ? 'm' : ''; return { id: 'vn:' + v.id.toLowerCase(), name: cleanName(v.name) || v.id, g: sex, r: rr, desc: [d.startsWith(rg) ? '' : rg, d].filter(Boolean).join('. ') }; }); }
    return vnAll;
  }
  const keyOf = (text, lang, id, sp = 1) => (isXS(id) ? [xKey(text, lang, id, sp)] : isCT(id) ? [ctKey(text, lang, id, sp)] : isVN(id) ? ['v1', id, ...Object.values(vnBody(text, sp))] : ['2', cfg.model, id, lang === 'vi' ? 'vi-' + (cfg.viCue || 'vi') : lang, stage(text, lang), ...(sp !== 1 ? [sp] : [])]).join('|');
  const dropClip = async k => { pipes.delete(k); memB -= mem.get(k)?.byteLength || 0; mem.delete(k); owed.delete(k); await idb('readwrite', st => st.delete(k)); };
  let using = 0, hot = 0; const lineA = [], lineB = []; let MOST = load('oneway', 0) ? 2 : 5, BACK = load('oneway', 0) ? 1 : 3;
  const nextUp = () => { while (using < MOST && lineA.length) { using++; hot++; lineA.shift()({ hot: 1 }); } while (using < (hot && MOST < 5 ? Math.min(BACK, hot + 1) : BACK) && lineB.length) { using++; lineB.shift()({ hot: 0 }); } }, promote = tag => { const i = lineB.findIndex(f => f.tag === tag); if (i >= 0) { lineA.push(lineB.splice(i, 1)[0]); nextUp(); } };
  const slot = (fast, tag) => new Promise(r => { r.tag = tag; (fast ? lineA : lineB).push(r); nextUp(); }), free = z => { using--; hot -= z.hot; nextUp(); };
  let slowT = load('lat', { m: '', a: [] }); if (Date.now() - (slowT.t || 0) > 36e5) slowT = { m: '', a: [] };   // số đo cũ không nói được gì về lúc này
  const jobAt = new Map();
  const noteLat = ms => { if (slowT.m !== cfg.model) slowT = { m: cfg.model, a: [] }; slowT.a = [...slowT.a, Math.round(ms)].slice(-7); slowT.t = Date.now(); slowT.best = Math.min(slowT.best || 1e9, Math.round(ms)); save('lat', slowT); watchLat(); };
  /* Fish đang chậm (mỗi câu trên 20 giây): có khi do chính tool gửi nhiều câu cùng lúc mà Fish làm lần lượt từng câu.
     Lúc đó chuyển sang gửi từng câu một, câu bạn chạm được ưu tiên tuyệt đối. Nhanh lại được thì giữ kiểu này nửa ngày, không thì 40 phút sau thử lại kiểu cũ. */
  const WIDE = [load('oneway', 0) ? 2 : 5, load('oneway', 0) ? 1 : 3]; let lane = load('lane', { till: 0 });
  const narrow = () => cfg.model === FREE && Date.now() < lane.till, jammed = () => cfg.model === FREE && Date.now() < (lane.jam || 0);
  function setLane() { if (gauge?.on) return; [MOST, BACK] = narrow() ? [2, 1] : jammed() ? [4, 2] : WIDE; }
  function watchLat() {
    const u = usual(); if (cfg.model !== FREE || gauge?.on) return;
    if (jammed()) { if (slowT.a.length > 4 && u > lane.solo * 1.6) { save('lane', lane = { till: Date.now() + 432e5, ok: 1, was: u }); slowT.a = slowT.a.slice(-1); } }
    else if (!narrow() && slowT.a.length > 2 && u > 20000) { save('lane', lane = { till: Date.now() + 24e5, was: u, n: 0 }); slowT.a = slowT.a.slice(-1); }
    else if (narrow() && !lane.ok && slowT.a.length > 3 && u < lane.was * .62) save('lane', lane = { ...lane, ok: 1, till: Date.now() + 432e5 });
    else if (narrow() && !lane.ok && slowT.a.length > 2 && u >= lane.was * .62) jamOn(u);
    setLane();
  }
  let jamErr = 0; function jamOn(solo) { save('lane', lane = { till: 0, jam: Date.now() + 216e5, solo }); slowT.a = slowT.a.slice(-2); }
  const liveCtl = new Set(), clearWay = keep => { for (const c of liveCtl) if (!keep.includes(c.k)) { c.off = true; c.kill?.(); } };
  const usual = () => { if (slowT.m !== cfg.model || !slowT.a.length) return 0; const a = [...slowT.a].sort((x, y) => x - y); return a[a.length >> 1]; };
  /* Lâu hơn hẳn lúc nhanh nhất gần đây: Fish đang làm lần lượt từng câu, câu tạo sẵn đang chắn đường câu bạn chạm */
  const crowded = () => cfg.model === FREE && (narrow() || (usual() > 5000 && usual() > (slowT.best || 1e9) * 1.6));
  let lastFish = null;                       // lần gọi gấp gần nhất: đợi tới lượt bao lâu, Fish làm bao lâu, bao nhiêu chữ
  let extraAt = 0, twins = 0; const begun = new Map(), soft = e => [0, 429.1].includes(e.code) || e.code >= 500;
  const late1 = () => narrow() || usual() > 20000 ? Math.max(24000, usual() * (narrow() ? 1.7 : 1.35)) : usual() ? Math.min(24000, Math.max(6000, usual() * 1.5)) : 9000, late2 = () => late1() * 2.4, shed = l => l.forEach(c => { c.off = true; c.kill?.(); });
  /* Bản trả tiền trả lời nhanh hơn hẳn. Chỉ dùng cho câu bạn đang ngồi đợi, và chỉ khi bạn bật. Cùng giọng, cùng model nên nghe không khác. */
  const PRO = 's3-pro'; let turboNo = 0; const turboNow = m => !!cfg.turbo && m === FREE && !!Q && state === 'load' && Date.now() > turboNo;
  const turboBad = e => { if (e.code === 402) { cfg.turbo = false; saveCfg(); toast('Tài khoản Fish hết số dư nên đã tắt phần gửi gấp. Tool dùng bản miễn phí như trước.', false, true); } else if (e.code !== -8) turboNo = Date.now() + 60000; };
  const turboAsk = a => ask1(a[0], a[1], a[2], a[3], PRO, true, a[6], a[7], {}).then(b => { track(d => { d.p += new TextEncoder().encode(a[0]).length; }); return b; }, e => { turboBad(e); throw e; });
  function ask(...a) {
    if (!a[5] || !turboNow(a[4])) return ask0(...a);
    return new Promise((res, rej) => { let left = 2, sent = false; const free1 = () => { if (sent) return; sent = true; ask0(...a).then(res, bad); }, bad = e => { if (!--left) rej(e); else free1(); }, t = setTimeout(free1, 5000); turboAsk(a).then(b => { clearTimeout(t); sent = true; res(b); }, bad); });
  }
  /* Câu bạn đang ngồi đợi có hạn chót chung cho mọi lần gửi lại. Quá hạn thì báo và đọc tạm bằng giọng máy, không đợi mãi. */
  const patience = () => narrow() || jammed() || usual() > 20000 ? 120000 : 60000; let giveAt = 0;
  const lastCall = () => { const p = patience(); return Q && giveAt ? Math.min(p, Math.max(8000, giveAt - Date.now())) : p; }, tooSlow = () => new FishErr(0, 'Fish không trả lời.');
  function ask0(...a) {
    if (!a[5]) { const b = a.slice(0, 8); b.length = 8; return ask1(...b, {}); }
    return new Promise((res, rej) => {
      let live = 0, n = 0, over = false, mine = 0; const quit = overdue(lastCall(), () => end(rej, tooSlow())), ts = [], cs = [], end = (f, x) => { if (over) return; over = true; quit(); twins -= mine; ts.forEach(clearTimeout); f(x); shed(cs); };
      const go = alt => { n++; live++; const c = { alt: !!alt }; cs.push(c); ask1(...a, c).then(b => end(res, b), e => { live--; if (over) return; if (soft(e) && n < 4) { live++; setTimeout(() => { live--; if (!over) go(); }, e.code === 429.1 ? 900 : 250); } else if (!live) end(rej, e); }); };
      const more = () => { if (!over && twins < 2) { twins++; mine++; extraAt = Date.now(); go(true); } };
      go(); if (a[4] === FREE) ts.push(setTimeout(more, late1()), setTimeout(more, late2()));
    });
  }
  /* Câu đang được tạo sẵn mà bạn chạm tới: đưa lên trước, quá giờ thường lệ thì gửi thêm lượt gấp */
  function urge(k, job, a) {
    promote(k); if (a[4] !== FREE) return job;
    return new Promise((res, rej) => {
      let over = false, live = 1, n = 0, mine = 0, bad = null; const quit = overdue(lastCall(), () => end(rej, tooSlow())), ts = [], cs = [], end = (f, x) => { if (over) return; over = true; quit(); twins -= mine; ts.forEach(clearTimeout); f(x); shed(cs); }, lost = e => { bad = e; if (!--live) end(rej, bad); };
      const more = must => { if (over || n > 1 || (!must && twins > 1)) return false; n++; live++; twins++; mine++; extraAt = Date.now(); const c = { alt: true }; cs.push(c); ask1(...a, c).then(b => { putClip(k, b); end(res, b); }, lost); return true; };
      const since = begun.get(k) || Date.now(); for (const w of [late1(), late2()]) ts.push(setTimeout(() => more(false), Math.max(300, since + w - Date.now())));
      job.then(b => end(res, b), e => { if (over) return; if (soft(e) && !n) more(true); lost(e); });
      if (turboNow(a[4])) { live++; turboAsk(a).then(b => { putClip(k, b); end(res, b); }, lost); }
    });
  }
  async function ask1(...a) { const ctl = a[8]; if (ctl) { ctl.k = a[7]; liveCtl.add(ctl); } try { return await ask2(a, ctl); } finally { liveCtl.delete(ctl); } }
  async function ask2(a, ctl) { watchLat(); for (let k = 0; ; k++) { const t0 = Date.now(); const z = await slot(a[5], a[7]); if (ctl?.off) { free(z); throw new FishErr(-8, 'Đã bỏ lượt này.'); } const t1 = Date.now(); if (a[7]) begun.set(a[7], t1); if (begun.size > 80) begun.delete(begun.keys().next().value); try { const b = await request(...a); if (a[4] === cfg.model) noteLat(Date.now() - t1); if (a[5]) lastFish = { q: t1 - t0, ms: Date.now() - t1, n: bare(a[0]).length, how: 'tải trọn' }; return b; } catch (e) { if (e.code === 0 && !ctl?.off && jammed() && Date.now() - t1 < 85000 && ++jamErr > 2) { jamErr = 0; save('lane', lane = { till: Date.now() + 432e5, ok: 1, was: usual() }); } if (e.code !== 429.1 || k > 2 || ctl?.off) throw e; } finally { free(z); } await new Promise(z => setTimeout(z, 700 + 500 * k)); } }
  const noVi = () => Date.now() - load('novi', 0) < 6048e5;
  async function fishClip(text, lang, id, fast, sp) {
    if (isXS(id)) return xClip(text, lang, id, sp); if (isCT(id)) return ctClip(text, lang, id, sp); if (isVN(id)) return vnClip(text, lang, id, sp);
    const k = keyOf(text, lang, id, sp), model = cfg.model;
    const hit = await getClip(k); if (hit) return hit;
    if (!key) throw new FishErr(-1, 'Chưa có khóa');
    if (fishCut()) throw new FishErr(-7, 'Fish đang bị ngắt vì có trừ tiền.');
    if (Date.now() < fishRest) throw new FishErr(-2, 'Đang nghỉ');
    if (model === FREE) { const w = fishLook(true); if (Date.now() >= FISH_END && fishBal == null) { await within(w, 4000).catch(() => {}); if (jobs.has(k)) return jobs.get(k); } }
    if (jobs.has(k)) { const j = jobs.get(k); if (!fast) return j; if (j.fast) return within(j, lastCall(), 'Fish không trả lời.'); if (!j.urged) j.urged = urge(k, j, [text, lang === 'vi' && noVi() ? undefined : lang, id, key, model, true, sp, k]); return j.urged; }
    if (lang === 'vi' && noVi()) lang = undefined;
    const p = ask(text, lang, id, key, model, fast, sp, k).catch(e => { if (((fast && model !== FREE) || (sp && sp !== 1)) && e.code === 400) return ask(text, lang, id, key, model); throw e; }).catch(e => { if (lang === 'vi' && e.code === 400) return ask(text, undefined, id, key, model, fast, sp, k).then(b => { save('novi', Date.now()); return b; }); throw e; }).then(b => { putClip(k, b); countClip(text, model); if (model === FREE) setTimeout(() => fishLook(), 2500); return b; }, e => { if (model === FREE && Date.now() >= FISH_END && [400, 402, 404, 410, 422].includes(e.code)) { fishRest = Date.now() + 36e5; throw new FishErr(-7, 'Fish có vẻ đã ngưng bản miễn phí.'); } if (e.code === 429) { fishRest = Date.now() + 30000; if (model === FREE) countLimit(); } else if (e.code === 429.1) fishRest = Date.now() + 4000; else if (e.code === 0 || e.code >= 500) fishRest = Date.now() + 10000; else if (e.code === 401 || e.code === 402) fishRest = Date.now() + 300000; throw e; }).finally(() => { jobs.delete(k); jobAt.delete(k); });
    p.fast = !!fast; jobAt.set(k, Date.now()); jobs.set(k, p); return p;
  }

  const within = (p, ms, m) => new Promise((res, rej) => { const t = setTimeout(() => rej(new FishErr(0, m || 'Fish trả lời quá lâu.')), ms); Promise.resolve(p).then(x => { clearTimeout(t); res(x); }, e => { clearTimeout(t); rej(e); }); });
  // Mỗi app chạy tool trả tệp tiếng về một kiểu khác nhau, gom hết về một dạng
  async function toBuf(x) {
    if (typeof x === 'string') { if (/^(?:SUQz|UklGR|\/\/[t-vN-P])[A-Za-z0-9+/\s]+={0,2}\s*$/.test(x)) x = 'data:;base64,' + x; const d = /^data:[^,]*;base64,/.exec(x), t = d ? atob(x.slice(d[0].length)) : x; return Uint8Array.from(t, c => c.charCodeAt(0) & 255).buffer; }
    if (x && typeof x.arrayBuffer === 'function') return x.arrayBuffer(); if (Array.isArray(x?.data || x)) return new Uint8Array(x.data || x).slice().buffer; return x ? new Uint8Array(x.buffer || x, x.byteOffset || 0, x.byteLength).slice().buffer : new ArrayBuffer(0);
  }
  const hdOf = h => (typeof h === 'string' ? h : h && typeof h === 'object' ? (Array.isArray(h) ? h.map(x => (x.name ? x.name + ': ' + x.value : String(x))) : Object.entries(h).map(([k, v]) => k + ': ' + v)).join('\r\n') : '');
  const get = (url, headers, type) => within(new Promise((res, rej) => { const bad = m => rej(new FishErr(0, m || FISH_MSG[0]));
    if (typeof GM_xmlhttpRequest === 'function') gmx({ method: 'GET', url, headers, responseType: type, timeout: 25000, anonymous: true, onload: r => { try { if (!(r.status >= 200 && r.status < 300)) return rej(new FishErr(r.status, FISH_MSG[r.status] || 'Fish trả về lỗi ' + r.status + '.')); if (type === 'json') res(typeof r.response === 'object' && r.response ? r.response : JSON.parse(r.responseText || r.response)); else toBuf(r.response).then(res, () => bad()); } catch { bad(); } }, onerror: () => bad(), ontimeout: () => bad('Fish trả lời quá lâu.') });
    else fetch(url, { headers, credentials: 'omit' }).then(r => r.ok ? r[type === 'json' ? 'json' : 'arrayBuffer']() : Promise.reject()).then(res, () => bad()); }), 27000);
  /* langs: một hay nhiều thứ tiếng. safe: chỉ giọng Fish cấp phép và giọng do AI thiết kế, không có giọng người dùng tải lên */
  function listVoices(q, langs, page, safe) {
    const p = new URLSearchParams({ page_size: 50, page_number: page, sort_by: q ? 'score' : 'task_count' }); if (q) p.set('title', q); for (const l of langs) p.append('language', l); if (safe) for (const x of ['licensed', 'voice_design']) p.append('source', x);
    return get('https://api.fish.audio/model?' + p, { Authorization: 'Bearer ' + key }, 'json');
  }

  /* ---------- Phát ---------- */
  let ac = null, unlocked = false;
  function unlock() {                        // trình duyệt chỉ cho phát tiếng sau khi người dùng chạm
    try { ac = ac || new (W.AudioContext || W.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); unlocked = true; } catch {}
  }
  for (const ev of ['pointerup', 'touchend', 'keydown']) W.addEventListener(ev, e => { if (e.isTrusted && (!unlocked || ac?.state !== 'running')) unlock(); }, { capture: true, passive: true });

  /* iPhone, iPad: máy đang gạt im lặng thì Safari tắt luôn tiếng Web Audio dù thanh phát vẫn chạy. Trong lúc đọc thì báo với máy đây là
     tiếng nghe như nhạc, video để vẫn ra loa; đọc xong trả lại như cũ, để không giữ loa và không vướng micro của AI Studio. */
  let loudN = 0, loudT = 0, loudWas = null, loudTold = false;
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  async function loudly(f) {
    clearTimeout(loudT); loudN++; const a = navigator.audioSession;
    if (a) { try { if (loudWas === null && a.type !== 'playback') { loudWas = a.type || 'auto'; a.type = 'playback'; } } catch {} }
    else if (IOS && !loudTold) { loudTold = true; toast('Nếu không nghe thấy gì, bạn tắt chế độ im lặng của máy nhé.'); }
    try { return await f(); } finally { if (!--loudN) { clearTimeout(loudT); loudT = setTimeout(() => { if (loudN || loudWas === null) return; try { if (a.type === 'playback') a.type = loudWas; } catch {} loudWas = null; }, 4000); } }
  }
  const playBuf = (...x) => loudly(() => playBuf0(...x)), playPipe = (...x) => loudly(() => playPipe0(...x));

  let stopNow = null, token = 0, telNow = false;
  // Chỗ lặng nhất quanh mốc ước lượng: để biết đang đọc tới câu nào trong một đoạn liền
  function cutsOf(au, w) {
    const d = au.getChannelData(0), sr = au.sampleRate, sum = w.reduce((a, b) => a + b, 0), out = [0]; let acc = 0; const step = Math.max(1, Math.round(sr * .02)), win = 5;
    for (let k = 0; k < w.length - 1; k++) {
      acc += w[k]; const c = au.duration * acc / sum, span = Math.min(1.4, au.duration * Math.min(w[k], w[k + 1]) / sum * .5), a = Math.max(out[k] + .1, c - span), b = Math.min(au.duration, c + span); let best = c, low = Infinity;
      for (let t = a; t < b; t += .02) { let e = 0; const s0 = Math.floor(t * sr); for (let q = 0; q < win; q++) for (let z = s0 + q * step, j = 0; j < step && z < d.length; j += 8, z += 8) e += d[z] * d[z]; e *= 1 + Math.abs(t - c) / (span || 1) * .5; if (e < low) { low = e; best = t + win * .01; } }
      out.push(best);
    }
    return out;
  }
  /* Fish nghỉ rất ngắn. Cảnh nghẹn thì nới các khoảng lặng có sẵn ra, giọng giữ nguyên.
     Trả về đoạn mới và hàm đổi mốc thời gian cũ sang mới */
  function breathe(au, st, rest = []) {
    const same = { au, map: t => t }; if (!st && !rest.length) return same;
    const sr = au.sampleRate, d = au.getChannelData(0), f = Math.round(sr * .02), n = Math.floor(d.length / f), e = new Float32Array(n); let top = 0;
    for (let i = 0; i < n; i++) { let q = 0; for (let j = i * f; j < (i + 1) * f; j += 2) q += d[j] * d[j]; e[i] = Math.sqrt(q / (f / 2)); if (e[i] > top) top = e[i]; }
    if (!top) return same; const low = top * .02, add = [], hush = []; let a = -1, sum = 0; const cap = Math.min(9, au.duration * (st > 1 ? 1.1 : .5));
    for (let i = 0; i <= n; i++) {
      if (i < n && e[i] < low) { if (a < 0) a = i; continue; } if (a < 0) continue; const len = (i - a) * .02, first = a === 0, last = i >= n; const at = Math.round((a + i) / 2) * f; a = -1;
      if (first || last || len < .18) continue; hush.push({ at, len }); if (len < .24 || !st) continue; const want = st > 1 ? Math.min(2.4, Math.max(.8, len * 2.4)) : Math.min(1.2, len * 1.6), more = Math.min(want - len, cap - sum); if (more > .05) { add.push([at, Math.round(more * sr)]); sum += more; }
    }
    // Khoảng lặng AI ghi rõ số giây: tìm chỗ im gần mốc đó nhất rồi chỉnh đúng bằng số giây ấy
    for (const [f0, sec] of rest) { const t = au.duration * f0, c = hush.filter(h => !h.used && Math.abs(h.at / sr - t) < Math.max(1, au.duration * .25)).sort((p, q) => Math.abs(p.at / sr - t) - p.len * 1.5 - Math.abs(q.at / sr - t) + q.len * 1.5)[0]; if (!c) continue; c.used = true; const m = Math.round(Math.max(0, sec - c.len) * sr), k = add.findIndex(x => x[0] === c.at); if (k >= 0) add.splice(k, 1); if (m) add.push([c.at, m]); }
    add.sort((p, q) => p[0] - q[0]);
    if (!add.length) return same; const out = ac.createBuffer(au.numberOfChannels, d.length + add.reduce((x, y) => x + y[1], 0), sr);
    for (let c = 0; c < au.numberOfChannels; c++) { const src = au.getChannelData(c), dst = out.getChannelData(c); let p = 0, q = 0; for (const [at, m] of add) { dst.set(src.subarray(p, at), q); q += at - p + m; p = at; } dst.set(src.subarray(p), q); }
    return { au: out, map: t => t + add.reduce((x, [at, m]) => x + (at / sr < t ? m / sr : 0), 0) };
  }
  // Đường ra loa: âm lượng, và lọc như qua điện thoại nếu người dùng bật
  function sink(vol) {
    const g = ac.createGain(); g.gain.value = vol; if (!(cfg.tel && (telNow || Q?.ls[Q.i]?.call))) { g.connect(ac.destination); return g; }
    let n = g; for (const [ty, f] of [['highpass', 230], ['lowpass', 5200], ['lowpass', 5200]]) { const q = ac.createBiquadFilter(); q.type = ty; q.frequency.value = f; n.connect(q); n = q; } const up = ac.createGain(); up.gain.value = 1.35; n.connect(up); up.connect(ac.destination); return g;
  }
  async function playBuf0(buf, tk, w, from = 0, onPart, st = 0, rest = [], way = null, slowBy = 1) {
    if (!ac) unlock();
    try { if (ac && ac.state !== 'running') await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 800))]); } catch {}
    let au; try { au = await within(ac.decodeAudioData(buf.slice(0)), 10000); } catch { au = null; }
    if (tk !== token) return;
    if (!au || ac.state !== 'running') throw new FishErr(-3, 'Trình duyệt chưa cho phát tiếng. Chạm vào câu thoại để nghe.');
    au = stretch(au, slowBy); const cut0 = w ? cutsOf(au, w) : [0], long = breathe(au, st, rest), cuts = cut0.map(long.map); au = long.au; const off = cuts[from] || 0, rate = way?.rate || 1, vol = way?.vol || 1, len = (au.duration - off) / rate;
    await new Promise(r => {
      const s = ac.createBufferSource(), g = ac.createGain(), t0 = ac.currentTime + .01, ts = []; s.buffer = au; s.playbackRate.value = rate; s.connect(g);
      if (cfg.tel && (telNow || Q?.ls[Q.i]?.call)) { let n = g; for (const [ty, f] of [['highpass', 230], ['lowpass', 5200], ['lowpass', 5200]]) { const q = ac.createBiquadFilter(); q.type = ty; q.frequency.value = f; n.connect(q); n = q; } const up = ac.createGain(); up.gain.value = 1.35; n.connect(up); up.connect(ac.destination); } else g.connect(ac.destination);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .015); if (len > .2) { g.gain.setValueAtTime(vol, t0 + len - .05); g.gain.linearRampToValueAtTime(0, t0 + len); }   // vào ra êm, không bị lụp bụp
      if (onPart) for (let k = from + 1; k < cuts.length; k++) ts.push(setTimeout(() => { if (tk === token) onPart(k); }, (cuts[k] - off) / rate * 1000));
      const fin = () => { ts.forEach(clearTimeout); stopNow = null; yieldNow = null; setTimeout(() => { try { g.disconnect(); } catch {} }, 60); r(); }; yieldNow = () => { const c = cuts.find((x, i) => i > from && t0 + (x - off) / rate > ac.currentTime + .06); if (c) try { s.stop(t0 + (c - off) / rate); } catch {} }; s.onended = fin; stopNow = () => { try { s.stop(); } catch {} fin(); }; s.start(t0, off); if (onBegin) { const f = onBegin; onBegin = null; setTimeout(f, Math.max(0, (t0 - ac.currentTime) * 1000)); }
    });
  }
  /* ---------- Phát ngay trong lúc Fish còn đang tạo (dùng cho cuộc gọi) ----------
     Xin tiếng dạng thô, nhận tới đâu phát tới đó, cả lượt nói là một lần xin nên không có chỗ nối giữa các câu.
     Trình duyệt nào không cho nhận từng phần thì tự quay về cách tải trọn đoạn. */
  let PSR = load('psr', 32000);
  const weigh = p => { const len = p.n / p.sr, x = len / Math.max(.05, (p.end - p.first) / 1000); if (len < 2) return; const to = x < 1.15 ? (p.sr > 24000 ? 24000 : 16000) : x < 1.8 && p.sr > 24000 ? 24000 : x > 5 && p.sr < 32000 ? (p.sr < 24000 ? 24000 : 32000) : p.sr; if (to !== PSR) save('psr', PSR = to); };
  const pipes = new Map(), pipeSay = { no: load('nopipe2', 0), fetchNo: load('nofetch', 0), textNo: load('notext', 0), tmNo: load('notm', 0), good: load('pipegood', 0) };
  const pipeOk = v => !!v && !isExt(v.id) && !!key && !fishCut() && Date.now() > pipeSay.no && Date.now() > fishRest;
  let lateN = 0; const late = ms => { if (ms < 4500) lateN = 0; else if (++lateN > 1) { lateN = 0; noPipe(); } };
  const noPipe = () => { pipeSay.no = Date.now() + 216e5; save('nopipe2', pipeSay.no); };
  const tmStream = () => { try { return typeof GM_xmlhttpRequest === 'function' && typeof GM_info !== 'undefined' && /tampermonkey/i.test(GM_info.scriptHandler || ''); } catch { return false; } };
  async function openStream(headers, body, stopper) {
    const url = 'https://api.fish.audio/v1/tts';
    if (Date.now() > pipeSay.tmNo && tmStream()) {
      const got = await new Promise(res => { const t = setTimeout(() => res(null), 6000); const rq = gmx({ method: 'POST', url, headers, data: body, responseType: 'stream', anonymous: true, onloadstart: x => { const st = x && x.response; if (st && typeof st.getReader === 'function') { clearTimeout(t); res({ status: x.status || 0, stream: st, type: '' }); } }, onload: () => res(null), onerror: () => { clearTimeout(t); res(null); }, ontimeout: () => res(null) }); stopper.f = () => { try { rq?.abort?.(); } catch {} }; });
      if (got) return got; stopper.f(); pipeSay.tmNo = Date.now() + 6048e5; save('notm', pipeSay.tmNo);
    }
    if (Date.now() < pipeSay.fetchNo) return textStream(url, headers, body, stopper);
    const c = new AbortController(); stopper.f = () => c.abort(); const t = setTimeout(() => c.abort(), 15000);
    try { const x = await fetch(url, { method: 'POST', headers, body, credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }); return { status: x.status, stream: x.body, type: x.headers.get('content-type') || '', why: x.headers.get('x-fish-error-code') || '' }; } catch { pipeSay.fetchNo = Date.now() + 864e5; save('nofetch', pipeSay.fetchNo); clearTimeout(t); return textStream(url, headers, body, stopper); } finally { clearTimeout(t); }
  }
  function textStream(url, headers, data, stopper) {
    if (typeof GM_xmlhttpRequest !== 'function' || Date.now() < pipeSay.textNo) throw new FishErr(-9, '');
    return new Promise((res, rej) => {
      let ctl = null, seen = 0, parts = 0, over = false; const stream = new ReadableStream({ start(c) { ctl = c; } }), open1 = x => { if (!open1.ok) { open1.ok = true; res({ status: x.status || 200, stream, type: '' }); } };
      const feed = x => { const t = typeof x.responseText === 'string' ? x.responseText : typeof x.response === 'string' ? x.response : ''; if (t.length <= seen) return; if (!seen) for (let i = 0; i < Math.min(4000, t.length); i++) { const c = t.charCodeAt(i); if (c > 255 && (c < 0xf700 || c > 0xf7ff)) { pipeSay.textNo = Date.now() + 6048e5; save('notext', pipeSay.textNo); over = true; if (!open1.ok) rej(new FishErr(-9, '')); return; } } const u = new Uint8Array(t.length - seen); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(seen + i) & 255; seen = t.length; open1(x); try { ctl.enqueue(u); } catch {} }; 
      const bad = () => { if (over) return; over = true; if (open1.ok) { try { ctl.error(new Error('lost')); } catch {} } else rej(new FishErr(-9, '')); };
      const rq = gmx({ method: 'POST', url, headers, data, responseType: 'text', overrideMimeType: 'text/plain; charset=x-user-defined', timeout: 45000, anonymous: true,
        onprogress: x => { if (over) return; const n = seen; feed(x); if (seen > n) parts++; },
        onload: x => { if (over) return; over = true; feed(x); if (!seen) return rej(new FishErr(-9, '')); if (parts < 2) { pipeSay.textNo = Date.now() + 6048e5; save('notext', pipeSay.textNo); noPipe(); } try { ctl.close(); } catch {} }, onerror: bad, ontimeout: bad });
      stopper.f = () => { try { rq?.abort?.(); } catch {} bad(); };
    });
  }
  function pipeTo(text, lang, id, sp, k) {
    const old = pipes.get(k); if (old && !old.err) return old;
    let go, no; const p = { k, id, sr: PSR, buf: new Float32Array(PSR * 12), n: 0, done: false, err: null, stop() {}, born: Date.now(), at: Date.now(), first: 0, end: 0 }; p.ready = new Promise((a, b) => { go = a; no = b; }); p.ready.catch(() => {}); pipes.set(k, p); while (pipes.size > 6) pipes.delete(pipes.keys().next().value);
    (async () => {
      const seat = await slot(true); const stopper = { f() {} }; p.stop = () => stopper.f(); let guard = 0;
      try {
        p.at = Date.now(); if (cfg.model === FREE) fishLook(true); const model = turboNow(cfg.model) ? PRO : cfg.model, t = lang === 'vi' ? viCues(sayVi(stage(text, lang))) : stage(text, lang), body = JSON.stringify({ text: t, reference_id: id || undefined, language: lang, format: 'pcm', sample_rate: p.sr, chunk_length: 300, latency: model === FREE ? 'balanced' : 'low', normalize: true, ...(sp !== 1 ? { prosody: { speed: sp } } : {}) });
        const x = await openStream({ 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'model': model }, body, stopper);
        if (x.status >= 400) throw new FishErr(x.status === 429 && /concurrency/i.test(x.why || '') ? 429.1 : x.status, FISH_MSG[x.status] || 'Fish đang bận.');
        if (!x.stream || /html|json/i.test(x.type)) throw new FishErr(-9, '');
        const rd = x.stream.getReader(); let odd = null, bell = () => { clearTimeout(guard); guard = setTimeout(() => stopper.f(), 15000); }; bell();
        for (;;) {
          const { value, done } = await rd.read(); if (done) break; bell(); let u = value instanceof Uint8Array ? value : new Uint8Array(value); if (!u.length) continue;
          if (!p.n && !odd && u[0] === 123 && /"(?:status|message|detail)"/.test(new TextDecoder().decode(u.subarray(0, 200)))) { let c = 500; try { c = +JSON.parse(new TextDecoder().decode(u)).status || 500; } catch {} throw new FishErr(c, FISH_MSG[c] || 'Fish đang bận.'); }
          if (odd !== null) { const z = new Uint8Array(u.length + 1); z[0] = odd; z.set(u, 1); u = z; odd = null; } if (u.length % 2) { odd = u[u.length - 1]; u = u.subarray(0, u.length - 1); }
          const m = u.length / 2, dv = new DataView(u.buffer, u.byteOffset, u.length); if (p.n + m > p.buf.length) { const z = new Float32Array(Math.max(p.buf.length * 2, p.n + m)); z.set(p.buf.subarray(0, p.n)); p.buf = z; }
          for (let i = 0; i < m; i++) p.buf[p.n + i] = dv.getInt16(i * 2, true) / 32768; p.n += m; if (!p.first && p.n) { p.first = Date.now(); if (model === cfg.model) { late(p.first - p.at); noteLat(p.first - p.at); } lastFish = { q: p.at - p.born, ms: p.first - p.at, n: bare(text).length, how: 'phát dần' }; go(p); }
        }
        if (p.n < p.sr * .1) throw new FishErr(-9, ''); p.done = true; p.end = Date.now(); if (cfg.model === FREE) setTimeout(() => fishLook(), 2500); weigh(p); countClip(text, model);
      } catch (e) {
        if (e instanceof FishErr && e.code === 402 && cfg.turbo && cfg.model === FREE) { turboBad(e); e = new FishErr(500, FISH_MSG[0]); }
        p.err = e instanceof FishErr ? e : new FishErr(p.n ? 0 : -9, FISH_MSG[0]); if (p.err.code === -9 || (p.err.code >= 400 && p.err.code < 500 && ![401, 402, 403, 404, 429, 429.1].includes(p.err.code))) noPipe(); if (p.err.code === 429) fishRest = Date.now() + 30000; p.done = true; no(p.err); if (!p.n) pipes.delete(k);
      } finally { clearTimeout(guard); free(seat); }
    })(); return p;
  }
  const wavOf = p => { const n = p.n, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, p.sr, true); v.setUint32(28, p.sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, p.buf[i])) * 32767, true); return b; };
  // Lấy tiếng cho một lượt nói: có sẵn thì dùng, không thì nhận từng phần, không được nữa thì tải trọn đoạn
  async function voiceSrc(text, lang, v, sp, keep) {
    const k = keyOf(text, lang, v.id, sp), hit = await getClip(k); const told = () => { if (keep && keep !== true) D.dispatchEvent(new CustomEvent('ggdoc:state', { detail: JSON.stringify({ id: keep, st: 'ready' }) })); }; if (hit) { told(); return { buf: hit }; }
    if (!pipeOk(v) || (jobs.has(k) && !pipes.has(k)) || (!pipeSay.good && !pipes.has(k) && [...pipes.values()].some(x => !x.done))) { const b = await fishClip(text, lang, v.id, true, sp); told(); return { buf: b }; }
    /* Chưa biết trình duyệt có phát dần được không thì xin cả hai cách, cách nào tới trước dùng cách đó.
       Biết rồi thì chỉ xin thêm khi đợi quá lâu. */
    const p = pipeTo(text, lang, v.id, sp, k), sure = !!pipeSay.good;
    return new Promise((res, rej) => {
      let over = false, lost = 0, t = 0, asked = false; const fail = e => { if (over) return; if (/^(?:401|402)$/.test(e.code) || ++lost > 1) { over = true; clearTimeout(t); rej(e); } };
      const whole = () => { clearTimeout(t); if (asked || over) return; asked = true; fishClip(text, lang, v.id, true, sp).then(buf => { if (over) return; over = true; if (!p.n) { p.stop(); pipes.delete(k); if (!sure) noPipe(); else late(Date.now() - p.at); } told(); res({ buf }); }, fail); };
      p.ready.then(() => { if (over) return; over = true; clearTimeout(t); if (!sure && !p.done && Date.now() > pipeSay.no) { pipeSay.good = 1; save('pipegood', 1); } if (keep) (async () => { while (!p.done) await new Promise(z => setTimeout(z, 200)); if (!p.err) { putClip(k, wavOf(p)); told(); } })(); res({ pipe: p }); }, e => { if (!asked) whole(); fail(e); });
      t = setTimeout(whole, sure ? 2800 : 0);
    });
  }
  let onBegin = null, sayId = '', yieldId = '', yieldNow = null;                  // người nghe đã nói chen: dứt câu đang đọc rồi nhường
  let lag = .2;                                                  // đệm trước bao nhiêu giây; mạng chập chờn thì tự tăng
  /* Trả về số lần bị hụt tiếng */
  async function playPipe0(p, tk, w, onPart, way, lang, from = 0) {
    if (!ac) unlock(); try { if (ac && ac.state !== 'running') await Promise.race([ac.resume(), new Promise(z => setTimeout(z, 800))]); } catch {} if (tk !== token) return 0;
    if (!ac || ac.state !== 'running') throw new FishErr(-3, 'Trình duyệt chưa cho phát tiếng. Chạm vào câu thoại để nghe.');
    const R = ac.sampleRate, step = p.sr * (way?.rate || 1) / R, out = sink(way?.vol || 1), live = new Set(), nap = ms => new Promise(z => setTimeout(z, ms)), long = () => p.n / p.sr;
    const guess = w.reduce((a, b) => a + b, 0) / (/zh|ja|ko/.test(lang) ? 4.6 : 14), T0 = Date.now(); let pos = 0, next = 0, on = false, need = lag, gaps = 0, part = 0, cuts = null, base = 0, dead = false, stuck = 0;
    while (pos === 0 && !dead) { const top = Math.min(p.n, p.sr * .5); let i = 0; while (i < top && Math.abs(p.buf[i]) < .006) i++; if (i < top || p.done || top >= p.sr * .5) { pos = Math.max(0, i - p.sr * .03); break; } await nap(30); if (tk !== token) return 0; }   // bỏ quãng lặng đầu
    if (from) { while (!p.done) { await nap(40); if (tk !== token) return 0; } cuts = cutsOf({ getChannelData: () => p.buf.subarray(0, p.n), sampleRate: p.sr, duration: long() }, w); pos = (cuts[from] || 0) * p.sr; part = from; }
    base = pos; stopNow = () => { dead = true; for (const s of live) try { s.stop(); } catch {} };
    try { for (;;) {
      if (ac.state !== 'running') { ac.resume?.().catch(() => {}); if (Date.now() - T0 > 6000 && ++stuck > 60) throw new FishErr(-3, 'Trình duyệt đang chặn tiếng. Chạm vào màn hình rồi gọi lại.'); }
      if (dead || tk !== token) return gaps; const have = (p.n - pos) / p.sr, el = (Date.now() - Math.max(p.first, T0 - 1500)) / 1000;
      if (!on) { const quickIn = el > .1 && (long() / Math.max(.05, (Date.now() - p.first) / 1000)) > 1.25; if (p.done || have >= 2.2 || (have >= need && quickIn)) { on = true; next = Math.max(next, ac.currentTime + .03); } }
      if (on) {
        // Đã phát hết phần nhận được mà Fish chưa gửi thêm: đợi đủ đệm rồi mới nói tiếp, đừng nhả từng mẩu
        if (!p.done && next < ac.currentTime + .04 && have < .15) { gaps++; on = false; need = Math.min(1.6, need + .5); lag = Math.min(1.2, lag + .25); next = 0; await nap(40); continue; }
        const lim = p.done ? p.n - 1 : p.n - 3, m = Math.floor((lim - pos) / step);
        if (m > (p.done ? 0 : R * .06)) {
          const b = ac.createBuffer(1, m, R), d = b.getChannelData(0), q = p.buf; for (let i = 0; i < m; i++) { const x = pos + i * step, j = Math.floor(x), f = x - j, a = q[j - 1] ?? q[j], c = q[j], e = q[j + 1] ?? 0, g = q[j + 2] ?? 0; d[i] = c + .5 * f * (e - a + f * (2 * a - 5 * c + 4 * e - g + f * (3 * (c - e) + g - a))); }
          const s = ac.createBufferSource(); s.buffer = b; s.connect(out); next = Math.max(next, ac.currentTime + .01); next = Math.round(next * R) / R; s.start(next); if (onBegin) { const f = onBegin; setTimeout(f, Math.max(0, (next - ac.currentTime) * 1000)); onBegin = null; } next += m / R; pos += m * step; live.add(s); s.onended = () => live.delete(s);
        } else if (p.done) { if (ac.currentTime >= next - .02) return p.err ? Promise.reject(p.err) : gaps; }
      }
      if (on && yieldId === sayId && sayId && w.length > 1 && p.done && !p.err) {
        cuts = cuts || cutsOf({ getChannelData: () => p.buf.subarray(0, p.n), sampleRate: p.sr, duration: long() }, w); const at = c => next - (pos - c * p.sr) / step / R, c = cuts.find((x, i) => i && at(x) > ac.currentTime + .06);
        if (c) { const T = at(c); for (const s of live) try { s.stop(T); } catch {} while (ac.currentTime < T && !dead && tk === token) await nap(20); return gaps; }
      }
      if (on && w.length > 1) { if (p.done && !cuts) cuts = cutsOf({ getChannelData: () => p.buf.subarray(0, p.n), sampleRate: p.sr, duration: long() }, w); const heard = (pos - Math.max(0, next - ac.currentTime) * R * step) / p.sr, sum = w.reduce((a, b) => a + b, 0), tot = Math.max(guess, long()); while (part < w.length - 1 && heard >= (cuts ? cuts[part + 1] : tot * w.slice(0, part + 1).reduce((a, b) => a + b, 0) / sum)) onPart(++part); }
      await nap(on ? 50 : 30);
    } } finally { stopNow = null; if (!gaps && on) lag = Math.max(.18, lag * .6); setTimeout(() => { try { out.disconnect(); } catch {} }, 400); }
  }
  const synth = W.speechSynthesis;
  try { synth?.getVoices(); } catch {}
  let utter = null, synthOk = false;
  /* iPhone chỉ cho giọng máy đọc nếu lần đầu gọi đúng lúc bạn chạm. Lúc phải đọc thay Fish thì đã qua cả phút, nên mở khóa sẵn từ cú chạm đầu bằng một câu trống. */
  if (IOS && synth) { const evs = ['touchend', 'pointerup'], prime = e => { if (!e.isTrusted) return; for (const x of evs) W.removeEventListener(x, prime, true); try { if (synth.speaking || synth.pending) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.rate = 2; synth.speak(u); } catch {} }; for (const x of evs) W.addEventListener(x, prime, { capture: true, passive: true }); }
  function phoneVoice(lang) {
    const vs = synth ? synth.getVoices() : []; if (!vs.length) return undefined;    // chưa biết
    const l = v => v.lang.replace('_', '-').toLowerCase(), fit = vs.filter(v => l(v).startsWith(lang) || (lang === 'zh' && /^cmn/.test(l(v))));
    return fit.find(v => l(v) === TAG[lang].toLowerCase()) || fit.find(v => !/hk|yue/.test(l(v))) || fit[0] || null;
  }
  async function playPhone(text, lang, tk, [rate, pitch, vol] = [1, 1, 1], uri = '') {
    if (lang === 'vi') text = sayVi(text);
    if (!synth) throw new FishErr(-4, 'Trình duyệt này không có giọng đọc sẵn.');
    let v = phoneVoice(lang); if (v === undefined) { await new Promise(r => setTimeout(r, 350)); v = phoneVoice(lang); }
    if (tk !== token) return;
    if (uri) v = synth.getVoices().find(x => x.voiceURI === uri) || v;
    if (v === null) throw new FishErr(-5, `Máy chưa có giọng tiếng ${LANGS[lang]}.`);
    await new Promise((r, j) => {
      const u = utter = new SpeechSynthesisUtterance(text); u.lang = TAG[lang]; if (v) u.voice = v; u.rate = rate; u.pitch = pitch; u.volume = vol;
      let started = false; const end = () => { clearTimeout(t1); clearTimeout(t2); stopNow = null; r(); };
      /* Bộ đọc của Android hay nuốt câu gửi ngay sau khi dừng câu trước: đợi một nhịp, chưa kêu thì gửi lại */
      let tries = 0, t1 = 0; const say = () => { if (tk !== token) return end(); tries++; try { synth.resume?.(); } catch {} synth.speak(u); t1 = setTimeout(look, 2200); };
      const look = () => { if (started || synth.speaking) return; hush = true; synth.cancel(); if (tries < 3) { t1 = setTimeout(() => { hush = false; say(); }, 300); return; } hush = false; j(IOS && v && !synthOk ? new FishErr(-4, 'iPhone chưa cho phát giọng máy. Bấm phát lại để nghe.') : new FishErr(-5, `Máy không đọc được tiếng ${LANGS[lang]}. Mở mục Giọng của máy để tải tiếng này.`)); end(); };
      let hush = false;
      const t2 = setTimeout(end, 9000 + text.length * 400);
      u.onstart = () => { started = synthOk = true; }; u.onend = end;
      u.onerror = e => { if (hush) return; clearTimeout(t1); clearTimeout(t2); stopNow = null; /interrupted|canceled/.test(e.error) ? r() : j(new FishErr(-5, e.error === 'not-allowed' ? 'Trình duyệt chưa cho phát tiếng. Chạm vào câu thoại để nghe.' : `Máy không đọc được tiếng ${LANGS[lang]}.`)); };
      stopNow = () => { synth.cancel(); end(); }; if (synth.speaking || synth.pending) { hush = true; synth.cancel(); t1 = setTimeout(() => { hush = false; say(); }, 150); } else say();
    });
  }
  // Câu dài thì cắt theo dấu câu để tiếng ra sớm hơn
  const cutsBy = (t, id) => (isCT(id) ? ctPieces(t).flatMap(x => pieces(x, true)) : pieces(t, isExt(id)));
  function pieces(t, vn) { if (t.length <= (vn ? 900 : 320)) return [t]; const out = []; let cur = ''; for (const s of sentsOf(t)) { if (cur && (cur + s).length > (vn ? 850 : 200)) { out.push(cur); cur = ''; } cur += s; } if (cur) out.push(cur); return out.flatMap(x => x.match(/[\s\S]{1,400}(?=\s|$)|[\s\S]{1,400}/g)).map(x => x.trim()).filter(Boolean); }

  const withCue = (t, cue) => cue ? `[${cue}] ${t}` : t, bare = t => tidy(t.replace(/\[[^\]]*\]/g, ' '));
  // Giọng của máy không diễn được, chỉ nhanh chậm, cao thấp, to nhỏ theo
  const phoneFeel = c => /whisper|softly/.test(c) ? [.9, .97, .7] : /shout|angry/.test(c) ? [1.1, 1.05, 1] : /excited|teasing|surprised|laughing/.test(c) ? [1.07, 1.14, 1] : /sad|crying|weary|tired|trembling|drowsy|begging|pleading|tears|unsteady|breaking/.test(c) ? [.84, .92, .9] : /cold|low, deep/.test(c) ? [.94, .85, 1] : /tender|coaxing|shy|hesitant|sincere/.test(c) ? [.91, 1.04, .9] : [1, 1, 1];
  let why = '';
  const keyFor = id => (isXS(id) ? xOf(id).key : isCT(id) ? ckey : key);
  const useFish = v => !!(v && v.id && (isVN(v.id) || keyFor(v.id)));
  const warned = new Set();
  function headFirst(text, lang) {
    const cjk = /zh|ja|ko/.test(lang), size = x => bare(x).length, MIN = cjk ? 5 : 20, ONE = cjk ? 20 : 64, MORE = cjk ? 42 : 130; if (size(text) <= (usual() > 8000 ? (cjk ? 110 : 330) : ONE)) return pieces(text);
    // cắt theo dấu hết câu; câu nào vẫn dài thì cắt thêm ở dấu phẩy
    const bits = sentsOf(text).flatMap(x => size(x) > ONE ? x.split(/(?<=[，、；：,;])(?![^\[]*\])/) : [x]).filter(x => x.trim()), out = []; let cur = '';
    for (const x of bits) { const top = out.length ? MORE : ONE; if (cur && size(cur) >= MIN && size(cur) + size(x) > top) { out.push(cur); cur = ''; } cur += x; }
    if (cur) { if (out.length && size(cur) < MIN) out[out.length - 1] += cur; else out.push(cur); }
    let cue = ''; return out.map(x => { x = x.trim(); const own = /^\[/.test(x), y = (own || !cue ? '' : cue + ' ') + x; for (const m of x.matchAll(/\[[^\]]+\]/g)) if (!SOUND.test(m[0].slice(1))) cue = m[0]; return y; }).filter(x => bare(x)).flatMap(x => pieces(x));
  }
  async function speak(text, lang, v, tk, cue = '', st = 0, rest = []) {   // text: có thể kèm sẵn [...]
    if (Q) Q.via = needKey(v) ? 'chưa nối ' + srcOf(v.id) : '';
    const quick = rush, ps = quick && useFish(v) && !isExt(v.id) ? headFirst(text, lang) : cutsBy(text, v?.id), got = useFish(v) && ps.length > 1 ? ps.map((p, i) => fishClip(p, lang, v.id, quick && !i)) : null; got?.forEach(x => x.catch(() => {}));
    for (const [n, p] of ps.entries()) {
      if (tk !== token) return;
      let fishFail = null;
      if (useFish(v)) {
        let buf = null; try { setState('load'); buf = await (cfg.model === FREE && !isExt(v.id) ? fishClip(p, lang, v.id, true) : got ? got[n] : fishClip(p, lang, v.id, quick)); } catch (e) { fishFail = e; if ([0, -2, 429.1].includes(e.code) || e.code >= 500) { await new Promise(z => setTimeout(z, 900)); if (tk !== token) return; fishRest = 0; try { buf = await fishClip(p, lang, v.id, quick); fishFail = null; } catch (f) { fishFail = f; } } }
        if (tk !== token) return;
        if (buf) { setState('play'); await playBuf(buf, tk, null, 0, null, isXS(v.id) ? 0 : st, ps.length === 1 && !isXS(v.id) ? rest : []); continue; }
        if (fishFail.code !== -2 && fishFail.message) why = fishFail.message; if (Q) Q.via = why.split('.')[0] || 'Fish đang nghỉ';
        if (!Q && fishFail.message && fishFail.code !== -2 && !warned.has(fishFail.code)) { warned.add(fishFail.code); setTimeout(() => warned.delete(fishFail.code), 120000); toast(fishFail.message + ' Tạm dùng giọng của máy.', fishFail.code === 401 || fishFail.code === 402); }
      }
      setState('play'); if (bare(p)) await playPhone(bare(p), lang, tk, phoneFeel(cue));
    }
  }
  // Hàng đợi: cả lượt thoại, đang ở câu nào, đọc tới câu nào. Còn hàng đợi thì thẻ phát còn hiện
  let Q = null, lingerT = 0;
  function halt() { token++; telNow = false; clearTimeout(lingerT); const f = stopNow; stopNow = null; try { f && f(); } catch {} try { synth?.cancel(); } catch {} mark(null); }
  function stop() { halt(); Q = null; wide = false; setState('idle'); }
  // Tạm dừng rồi nghe tiếp từ đầu câu đang dở (giọng của máy trên Android không dừng giữa câu được)
  function pause() { if (!Q) return stop(); halt(); mark(Q.ls[Q.i]); setState('paused'); }
  function toggle() {
    if (state === 'load' || state === 'play') return pause();
    if (state === 'paused' && Q) return playLines(Q.ls, Q.i, Q.end);
    const [ls, i] = linesHere(); if (!ls.length) return toast('Chỗ đang xem chưa có câu thoại nào đọc được. Lướt tới lượt muốn nghe rồi chạm lại.', false, false, true);
    playLines(ls, i);
  }
  function goTo(k) { if (Q && Q.ls[k]) playLines(Q.ls, k, cfg.follow ? Q.ls.length - 1 : k); }
  // Lời dẫn xen giữa càng dài thì nghỉ càng lâu, giống nhịp của cảnh
  function between(a, b) { try { const g = D.createRange(); g.setStart(a.range.endContainer, a.range.endOffset); g.setEnd(b.range.startContainer, b.range.startOffset); return plain(g.toString()).trim().length; } catch { return 999; } }
  const gapOf = (a, b) => 260 + Math.min(1300, between(a, b) * 7);
  /* Các câu gần nhau của cùng một người được tạo trong một lần, để giọng nối hơi từ câu trước sang câu sau.
     Chỉ dẫn có hiệu lực tới khi gặp chỉ dẫn mới nên cách nói giống nhau thì chỉ ghi một lần. */
  const canFlow = () => !!pipeSay.good && Date.now() > pipeSay.no;
  function unitOf(ls, i, end) {
    const v = voiceOf(ls[i]), lang = langOf(ls[i], v); let j = i, size = ls[i].text.length; const vn = isVN(v?.id), most = isCT(v?.id) || isXS(v?.id) ? 0 : vn ? 30 : 4, cjk = /zh|ja|ko/.test(lang), room = vn ? 880 : !canFlow() ? (cjk ? 70 : 170) : lang === 'vi' ? 420 : 260, far = vn ? 1500 : 170;
    if ((cfg.flow || vn) && useFish(v)) while (j < end && !ls[j + 1].tale && j - i < most && !ls[j + 1].call === !ls[i].call && voiceOf(ls[j + 1]) === v && langOf(ls[j + 1], v) === lang && size + ls[j + 1].text.length + (vn ? 12 * (j + 2 - i) : 0) <= room && between(ls[j], ls[j + 1]) <= far) size += ls[++j].text.length;
    if (j === i) return { i, j, v, lang, text: '' };
    let text = '', last = '', st = 0, said = 0, prevTail = 0; const rest = []; for (let k = i; k <= j; k++) {
      const act = actOf(ls[k], v); if (prevTail) rest.push([said, prevTail]); for (const [a, b] of act.rest || []) rest.push([said + a, b]); prevTail = act.tail || 0; said += act.n || [...ls[k].text].length; st = Math.max(st, act.st || 0); const cue = act.cues.join('|'), same = k > i && cue === last && !SOUND.test(act.cues[0] || '');
      if (k > i) text += act.st > 1 || between(ls[k - 1], ls[k]) > 70 ? ' [long-break] ' : ' [break] '; if (vn && k > i) text += '\n';
      text += same && !act.st ? ls[k].text : (!cue && last ? br(baseOf(v) || 'back to a normal, relaxed tone') + ' ' : '') + act.rich; last = cue;
    }
    return { i, j, v, lang, text, st, rest: rest.map(([a, b]) => [a / said, b]), w: ls.slice(i, j + 1).map(l => [...l.text].length + 3) };
  }
  const chainOf = (ls, end) => { const out = []; for (let k = 0; k <= end && out.length < 40;) { if (ls[k].tale) { k++; continue; } const u = unitOf(ls, k, end); out.push(u); k = u.j + 1; } return out; };
  const haveClip = async k => { const p = pipes.get(k); return !!(p && p.done && !p.err) || !!(await getClip(k)); };
  async function coverOf(ls, i, end) { if (!cfg.flow || end <= 0) return null; const u = chainOf(ls, end).find(x => i >= x.i && i <= x.j); return u && u.text && useFish(u.v) && u.i < i && await haveClip(keyOf(u.text, u.lang, u.v.id)) ? u : null; }
  /* Đoạn dài chưa có sẵn mà phải chờ: xin riêng mấy chữ đầu. Trả về 'head' nếu mấy chữ đầu về trước. */
  async function sooner(ls, i, u, v, lang, tk) {
    const act = actOf(ls[i], v), solo = u.text ? null : oneShot(ls[i], v), k = u.text || solo ? keyOf(u.text || solo.text, lang, v.id) : ''; if (k && await haveClip(k)) return null; if (tk !== token || Date.now() < fishRest) return null;
    const ps = headFirst(act.rich, lang), flow = canFlow() && pipeOk(v), x = u.text ? u : solo; if (!u.text && ps.length < 2) return null;
    const heads = () => { const c = ps.map((p, n) => fishClip(p, lang, v.id, n < 2)); c.forEach(q => q.catch(() => {})); return c[0]; };
    const main = flow && flows(x) ? voiceSrc(x.text, lang, v, 1, true) : jobs.get(k); if (!main) { heads(); return 'head'; }
    return new Promise(res => { let left = 2; const no = () => { if (!--left) res('head'); }, t = setTimeout(() => heads().then(() => res('head'), no), flow ? 1400 : 0); main.then(() => { clearTimeout(t); res(null); }, () => { clearTimeout(t); heads().catch(() => {}); res('head'); }); });
  }
  const partsOf = (ls, u) => (u.text ? [u.text] : headFirst(actOf(ls[u.i], u.v).rich, u.lang)).map(y => ({ y, k: keyOf(y, u.lang, u.v.id) }));
  async function gather(ls, end, tk) {
    if (usual() < 3000 || ls.some(l => l.tale || l.call)) return; const us = chainOf(ls, end).slice(0, 8).filter(u => useFish(u.v) && !isExt(u.v.id)); if (!us.length) return;
    for (let n = us.length; n--;) if (await recall(ls, us[n].i, end, us[n].v, us[n].lang)) us.splice(n, 1); if (tk !== token || !us.length) return; const all = us.map(u => ({ ps: partsOf(ls, u), lang: u.lang, id: u.v.id, dur: ls.slice(u.i, u.j + 1).reduce((n, l) => n + l.text.length, 0) / (/zh|ja|ko/.test(u.lang) ? 4.6 : 14) * 1000 })), T = Date.now(); let bad = false;
    for (const x of all) for (const p of x.ps) if (!(await haveClip(p.k))) { p.wait = true; fishClip(p.y, x.lang, x.id, x === all[0]).then(() => { p.wait = false; }, () => { bad = true; }); }
    while (tk === token && !bad && Date.now() - T < 85000) {
      let room = 0, wait = 0; for (const [n, x] of all.entries()) { let left = 0; for (const p of x.ps) if (p.wait) left = Math.max(left, n ? 700 : 1, (jobAt.get(p.k) || Date.now()) + usual() * 1.1 - Date.now()); wait = Math.max(wait, left - room); room += x.dur; }
      if (wait <= 0) return; if (Q) { const due = Date.now() + wait; if (!Q.due || Math.abs(due - Q.due) > 1500) Q.due = due; if (state !== 'load') setState('load'); else drawCard(); }
      await new Promise(z => setTimeout(z, 250));
    }
  }
  let waited = null;                         // lần nghe gần nhất phải đợi bao lâu
  async function playLines(ls, at = 0, end = ls.length - 1, smooth = false) {
    const was = Q && Q.ls === ls ? Q : null; let old = was?.grp || null; halt(); const tk = token; if (!ls.length) return stop(); if (Date.now() - heard > 6e4) save('heard', heard = Date.now()); Q = { ls, i: at, end, live: was?.live || null, grow: !!was?.grow };
    { const T = Date.now(); onBegin = () => { if (tk === token) waited = { ms: Date.now() - T, how: Q?.how || '', fish: lastFish }; }; }
    if (!live && cfg.call && ls[0].turn.isConnected) try { const f = markCalls(ls[0].turn).ls; for (const l of ls) if (f[l.i]?.text === l.text) { l.call = f[l.i].call; l.peer = f[l.i].peer; } } catch {}
    try {
      let spoke = 0; if (smooth && !at) { Q.whole = true; mark(ls[0]); await gather(ls, end, tk); if (tk !== token) return; Q.due = 0; Q.whole = false; }
      for (let i = at; i <= end; i++) {
        if (Q.grow) end = Q.end;
        if (ls[i].tale) {
          const l = ls[i], [how, uri] = teller(l.lang); if (tk !== token) return; Q.i = i; Q.grp = null; Q.via = ''; old = null; mark(l); setState('play');
          // Trong lúc giọng máy kể thì tạo sẵn câu thoại kế tiếp, tới lượt là Char nói ngay
          let k = i + 1; while (k <= end && k < i + 5 && ls[k].tale) k++; if (k <= end && !ls[k].tale && Date.now() > fishRest) { const u = unitOf(ls, k, end); if (useFish(u.v)) fishClip(u.text || pieces(actOf(ls[k], u.v).rich, isExt(u.v.id))[0], u.lang, u.v.id).catch(() => {}); }
          try { await playPhone(l.text, l.lang, tk, how, uri); } catch (e) { if (tk !== token) return; if (e.code !== -5 || /chưa cho phát/.test(e.message)) throw e; if (!warned.has('tale')) { warned.add('tale'); toast(e.message + ' Tạm chỉ đọc thoại.', false, true); } }
          if (tk !== token) return; if (i < end) await new Promise(r => setTimeout(r, ls[i + 1].tale ? 160 : 260)); continue;
        }
        const l = ls[i], v = voiceOf(l), lang = langOf(l, v); if (tk !== token) return;
        Q.i = i; giveAt = Date.now() + patience(); mark(l); setState(useFish(v) ? 'load' : 'play');
        // Câu này từng nghe rồi: phát lại đúng đoạn tiếng lần trước
        const rc = Q.grow || Q.live ? null : await recall(ls, i, end, v, lang); if (tk !== token) return;
        if (rc) {
          if (i === at) Q.how = 'có sẵn'; old = null; Q.grp = rc.text ? rc : null; Q.via = ''; setState('play'); const nk = rc.j + 1;
          if (nk <= end && !ls[nk].tale) (async () => { const nv = voiceOf(ls[nk]); if (await recall(ls, nk, end, nv, langOf(ls[nk], nv)) || tk !== token || Date.now() < fishRest) return; const n = await unitBest(ls, nk, end); if (tk === token && useFish(n.v) && (vkey || !isVN(n.v.id))) fishClip(n.text || (isExt(n.v.id) ? cutsBy(actOf(ls[nk], n.v).rich, n.v.id) : headFirst(actOf(ls[nk], n.v).rich, n.lang))[0], n.lang, n.v.id).catch(() => {}); })();
          if (rc.text) await playBuf(rc.bufs[0], tk, rc.w, i - rc.i, k => { Q.i = rc.i + k; mark(ls[Q.i]); setState('play'); }, rc.st, rc.rest);
          else for (const b of rc.bufs) { await playBuf(b, tk, null, 0, null, isXS(v.id) ? 0 : rc.st, rc.bufs.length === 1 && !isXS(v.id) ? rc.rest : []); if (tk !== token) return; }
          if (tk !== token) return; spoke++; i = rc.j; if (i < end) await new Promise(r => setTimeout(r, Math.max(ls[i + 1].tale ? 320 : gapOf(ls[i], ls[i + 1]) * (1 + rc.st * .45), (actOf(ls[i], v).tail || 0) * 1000))); continue;
        }
        // Nghe tiếp giữa một đoạn đã tạo: phát lại từ đúng câu đó, không gọi Fish lần nữa
        let u = old && i > old.i && i <= old.j && old.j <= end && old.v === v ? old : null; if (!u && i === at && at && !Q.grow) { u = await coverOf(ls, i, end); if (tk !== token) return; if (u) old = u; } if (!u && !Q.grow && !Q.live && usual() > 9000 && cfg.flow) { const w = await covered(ls, i, end); if (tk !== token) return; if (w) old = u = w; }
        u = u || await unitBest(ls, i, end); if (tk !== token) return; const whole = i === at && !Q.grow && narrow() && !!u.text && u.text.length < 420;
        if (i === at && crowded() && useFish(v) && !isExt(v.id)) { const ks = (u.text ? [u.text] : []).concat(headFirst(actOf(l, v).rich, lang), pieces(actOf(l, v).rich)).map(p => keyOf(p, lang, v.id)); if (!(await haveClip(ks[0]))) { if (tk !== token) return; clearWay(ks); } }
        if (i === at) Q.how = u.text && await haveClip(keyOf(u.text, lang, v?.id)) ? 'có sẵn' : 'tạo mới'; if (tk !== token) return;
        /* Vừa bấm nghe mà cả cụm chưa tạo sẵn: tạo riêng câu đầu để có tiếng ngay, phần sau tạo song song */
        const known = async x => !!x && (pipes.has(keyOf(x.text, lang, v.id)) || jobs.has(keyOf(x.text, lang, v.id)) || !!(await getClip(keyOf(x.text, lang, v.id))));
        let one = null, src = null; const stream = useFish(v) && u !== old && canFlow() && pipeOk(v);
        if (stream) { one = oneShot(l, v); if (u.text && u.j > i && !(await known(u)) && flows(one) && await known(one)) u = { i, j: i, v, lang, text: '' }; if (tk !== token) return; }
        if (!(stream && flows(u.text ? u : one)) && i === at && !whole && u !== old && u.j > i && useFish(v) && !isExt(v.id)) { const ready = await getClip(keyOf(u.text, lang, v.id)); if (tk !== token) return; if (!ready && !jobs.has(keyOf(u.text, lang, v.id))) u = { i, j: i, v, lang, text: '' }; }
        let first = null; if (useFish(v) && !isExt(v.id) && usual() > 3000 && !Q.how.startsWith('có')) { const ks = [...(u.text ? [keyOf(u.text, lang, v.id)] : []), ...partsOf(ls, { i, text: '', v, lang }).slice(0, 1).map(p => p.k)], t0 = Math.min(...ks.map(k => jobAt.get(k) || Infinity), Date.now()); Q.due = turboNow(cfg.model) ? Date.now() + 3000 : t0 + usual(); drawCard(); }
        if (i === at && !whole && u !== old && useFish(v) && !isExt(v.id)) { first = await sooner(ls, i, u, v, lang, tk); if (tk !== token) return; if (first === 'head') u = { i, j: i, v, lang, text: '' }; }
        const nx = u.j < end && !ls[u.j + 1].tale ? ls[u.j + 1] : null; old = null;
        if (nx && Date.now() > fishRest) setTimeout(async () => { if (tk !== token || (usual() > 9000 && !Q?.live && await covered(ls, u.j + 1, end))) return; const n = await unitBest(ls, u.j + 1, end); if (tk !== token) return; if (useFish(n.v) && (vkey || !isVN(n.v.id))) fishClip(n.text || (isExt(n.v.id) ? cutsBy(actOf(nx, n.v).rich, n.v.id) : headFirst(actOf(nx, n.v).rich, n.lang))[0], n.lang, n.v.id).then(() => { const m = ls[n.j + 1]; if (tk !== token || n.j >= end || !m || m.tale || Date.now() < fishRest) return; const z = unitOf(ls, n.j + 1, end); if (useFish(z.v) && !isExt(z.v.id)) fishClip(z.text || pieces(actOf(m, z.v).rich)[0], z.lang, z.v.id).catch(() => {}); }, () => {}); }, i === at ? 30 : 400);
        let buf = null, heavy = 0, played = false; const go = first === 'head' ? null : u.text ? u : one, k0 = go ? keyOf(go.text, lang, v?.id) : '';
        if (useFish(v) && !isExt(v.id) && go && (stream ? flows(go) : pipes.get(k0)?.done && !pipes.get(k0).err)) {
          try { src = stream ? await voiceSrc(go.text, lang, v, 1, true) : { pipe: pipes.get(k0) }; } catch {} if (tk !== token) return;
          if (src?.pipe) {
            noteAt(ls, u.i, u.j, v, lang, [go.text], go); Q.grp = u.text ? u : null; Q.via = ''; setState('play'); let good = true; try { await playPipe(src.pipe, tk, go.w, k => { Q.i = u.i + k; mark(ls[Q.i]); setState('play'); }, null, lang, i - u.i); } catch (e) { if (tk !== token) return; if (e.code === -3) throw e; good = src.pipe.n / src.pipe.sr > go.w.reduce((x, y) => x + y, 0) / (/zh|ja|ko/.test(lang) ? 4.6 : 14) * .6; pipes.delete(k0); }
            if (tk !== token) return; if (good) { i = u.j; played = true; spoke++; }
          } else if (src?.buf && u.text) buf = src.buf;
        }
        if (u.text && !buf && !played) { try { buf = await fishClip(u.text, lang, v.id, cfg.model === FREE); } catch {} if (tk !== token) return; }
        if (played) { /* đã phát xong */ } else if (buf) { noteAt(ls, u.i, u.j, v, lang, [u.text], u); Q.grp = u; Q.via = ''; setState('play'); await playBuf(buf, tk, u.w, i - u.i, k => { Q.i = u.i + k; mark(ls[Q.i]); setState('play'); }, u.st, u.rest); i = u.j; heavy = u.st; }
        else { Q.grp = null; const act = actOf(l, v); heavy = act.st || 0; rush = i === at; if (useFish(v)) noteAt(ls, i, i, v, lang, rush && !isExt(v.id) ? headFirst(act.rich, lang) : cutsBy(act.rich, v.id), { st: heavy, rest: (act.rest || []).map(([a, b]) => [a / (act.n || 1), b]) }); try { const p = speak(act.rich, lang, v, tk, act.cues.join(', '), heavy, (act.rest || []).map(([a, b]) => [a / (act.n || 1), b])); rush = false; await p; spoke++; } catch (e) { if (tk !== token) return; if (e.code !== -5 || /chưa cho phát/.test(e.message) || !spoke || i >= end) throw e; toast('Máy bỏ lỡ một câu, đọc tiếp câu sau.', false, true); } }
        if (tk !== token) return; if (nx || i < end) await new Promise(r => setTimeout(r, Math.max(ls[i + 1].tale ? 320 : gapOf(ls[i], ls[i + 1]) * (1 + heavy * .45), (actOf(ls[i], v).tail || 0) * 1000)));
        // Đang gọi điện mà AI còn viết: chờ câu kế tiếp hiện ra rồi nói tiếp
        if (tk === token && Q.grow) { let w = 0; while (tk === token && Q.live && i >= Q.end) { if (!w++) { mark(null); setState('load'); } await new Promise(r => setTimeout(r, 150)); } if (tk !== token) return; end = Q.end; }
      }
    } catch (e) { if (tk === token) { toast(e.message || 'Không phát được câu này.', false, e.code === -5); pause(); } return; }
    if (tk === token) { mark(null); setState('done'); linger(); }
  }
  // Đọc xong thì thẻ phát nán lại một lát để còn nghe lại, rồi tự ẩn
  function linger() { clearTimeout(lingerT); lingerT = setTimeout(() => { if (state === 'done') { if (wide || open) linger(); else stop(); } }, 7000); }
  async function retake() {                  // mỗi lần tạo, Fish diễn hơi khác nhau
    if (!Q) return; const { ls, i } = Q, l = ls[i], v = voiceOf(l);
    if (useFish(v)) { if (Date.now() < (isXS(v.id) ? xOf(v.id).rest : isCT(v.id) ? ctRest : isVN(v.id) ? vnRest - 12000 : fishRest)) return toast(isXS(v.id) ? xOf(v.id).why + '.' : isCT(v.id) ? ctWhy + '.' : isVN(v.id) ? vnSay() + '.' : 'Fish đang nghỉ, dùng lại được sau ' + inTime(fishRest) + '.'); const u = Q.grp; halt(); setState('load'); const tk = token, lang = langOf(l, v); if (u?.text && i >= u.i && i <= u.j) { for (let k = u.i; k <= u.j; k++) await forgetAt(ls[k], v); await dropClip(keyOf(u.text, u.lang, v.id)); if (tk !== token) return; Q.grp = null; return playLines(ls, u.i, u.j); } await forgetAt(l, v); for (const p of cutsBy(actOf(l, v).rich, v.id)) await dropClip(keyOf(p, lang, v.id)); if (tk !== token) return; }
    playLines(ls, i, i);
  }
  async function preview(v) { if (isVN(v.id)) return sample(v, 'vi'); if (isXS(v.id)) return sample(v, v.lang, cfg.feel ? v.style || baseOf(v) : ''); if (isCT(v.id)) return sample(v, v.lang); stop(); const tk = token; try { const st = cfg.feel ? v.style || baseOf(v) : ''; await speak(withCue(SAMPLE[v.lang], st), v.lang, v, tk, st); } catch (e) { if (tk === token) toast(e.message, false, e.code === -5); } if (tk === token) setState('idle'); }

  const isTone = b => { if (!b || b.byteLength < 500) return false; const c = new Uint8Array(b)[0]; return c !== 60 && c !== 123; };   // không phải trang web hay thư báo lỗi
  const firstOf = ps => new Promise((res, rej) => { let n = ps.length; ps.forEach(p => p.then(res, e => { if (!--n) rej(e); })); });
  // Đoạn mẫu của giọng trên Fish, giữ lại trong máy để lần sau nghe ngay
  async function fishSample(a) {
    const k = 'fs|' + a.id, hit = await getClip(k); if (isTone(hit)) return hit; const web = /^https:\/\//;
    const take = async u => { let got = false; const ok = b => { if (!isTone(b)) throw new Error('không phải âm thanh'); got = true; return b; };
      const b = await firstOf([get(u, {}, 'arraybuffer').then(ok), new Promise(z => setTimeout(z, 2500)).then(() => { if (got) throw 0; return within(fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)), 20000); }).then(ok)]); putClip(k, b); return b; };
    if (web.test(a.audio || '')) { try { return await take(a.audio); } catch {} }     // link trong danh sách có thể đã hết hạn
    const x = await get('https://api.fish.audio/model/' + a.id, { Authorization: 'Bearer ' + key }, 'json'), u = x.samples?.find(z => z.audio)?.audio; if (!web.test(u || '')) throw new Error('không có đoạn mẫu'); return take(u);
  }
  // Cho máy tự phát thẳng từ link, phải gọi ngay lúc chạm. Trang chặn thì bỏ qua, đã có đường tải về
  function streamSample(u) {
    const el = new Audio(); let dead = false; el.preload = 'auto';
    const on = new Promise((res, rej) => { el.addEventListener('playing', () => dead ? el.pause() : res({ el }), { once: true }); el.addEventListener('error', rej, { once: true }); try { el.src = u; el.play()?.catch(rej); } catch (e) { rej(e); } });
    return { on, drop() { dead = true; try { el.pause(); el.removeAttribute('src'); el.load(); } catch {} } };
  }
  const playEl = el => loudly(() => new Promise(r => { let at = -1, still = 0; const end = () => { clearInterval(t); stopNow = null; try { el.pause(); } catch {} r(); }, t = setInterval(() => { still = el.currentTime === at ? still + 1 : 0; at = el.currentTime; if (still > 5) end(); }, 1000); stopNow = end; el.addEventListener('ended', end); el.addEventListener('error', end); if (el.ended) end(); }));
  // Nghe thử: nhiều đường chạy cùng lúc, đường nào có tiếng trước thì phát. Đoạn mẫu không tới thì tạo một câu ngắn
  async function sample(a, lang, style) {
    stop(); const tk = token; setState('load'); let live = null, won = false;
    try {
      let g;
      if (isXS(a.id)) g = { b: await xSample(a, lang, style) }; else if (isCT(a.id)) g = { b: await ctSample(a, lang) }; else if (isVN(a.id)) { try { g = { b: await vnSample(a.id) }; } catch { if (tk === token) { setState('idle'); toast('Chưa lấy được đoạn mẫu. Mở trang giọng của VieNeu để nghe.'); openFish(linkOf(a.id)); } return; } }
      else {
        const ways = [], make = async () => { if (won || tk !== token) throw 0; if (Date.now() < fishRest) throw new FishErr(-2, 'Fish đang nghỉ một lát, bạn thử lại sau vài giây.'); if (!style) toast('Đoạn mẫu chưa tới, tool đang tạo một câu ngắn.'); return { b: await within(fishClip(withCue(SAMPLE[lang], style), lang, a.id, cfg.model === FREE), 40000) }; };
        if (style) ways.push(make());
        else {
          if (/^https:\/\//.test(a.audio || '') && !mem.has('fs|' + a.id)) { live = streamSample(a.audio); ways.push(live.on); }
          const got = fishSample(a).then(b => ({ b })); ways.push(got, Promise.race([got.then(() => 1, () => 0), new Promise(z => setTimeout(z, 8000))]).then(x => { if (x === 1) throw 0; return make(); }));
        }
        let why = null; ways.forEach(p => p.catch(e => { if (e instanceof FishErr && (!why || e.code)) why = e; }));
        try { g = await firstOf(ways); } catch (e) { throw why || e; } won = true;
      }
      if (tk !== token) return; setState('play'); if (g.el) await playEl(g.el); else { live?.drop(); live = null; await playBuf(g.b, tk); }
    } catch (e) { if (tk === token) toast(e?.message || 'Không nghe thử được giọng này.', e?.code === 401); }
    finally { won = true; live?.drop(); }
    if (tk === token) setState('idle');
  }

  /* ---------- Gạch chân câu nghe được, không chèn gì vào khung chat ---------- */
  const HL = W.CSS && CSS.highlights && typeof Highlight === 'function';
  let hlAll = null, hlNow = null, hlDim = null, hlGone = null;
  if (HL) { try { hlAll = new Highlight(); hlNow = new Highlight(); CSS.highlights.set('ggdoc-line', hlAll); CSS.highlights.set('ggdoc-now', hlNow); hlDim = new Highlight(); hlDim.priority = 1; hlGone = new Highlight(); hlGone.priority = 2; CSS.highlights.set('ggdoc-gone', hlGone); CSS.highlights.set('ggdoc-cue', hlDim); const s = D.createElement('style'); s.id = 'ggdoc-hl'; D.head.append(s); } catch { hlAll = hlNow = null; } }
  // Màu lấy từ theme đang dùng, ghi hẳn giá trị vì ::highlight không đọc được biến ở trình duyệt cũ
  let hlC = '', hlBase = '';
  /* Vạch đánh dấu câu thoại. Ẩn thì tool vẫn biết câu nào là thoại, chạm vẫn đọc, chỉ không vẽ gì lên chữ */
  const LINE = { off: ['Ẩn', () => ''], dim: ['Mờ', c => `::highlight(ggdoc-line){text-decoration:underline dotted 1px rgba(128,128,128,.35);text-decoration:underline dotted 1px color-mix(in srgb,${c} 32%,transparent)}`], on: ['Rõ', c => `::highlight(ggdoc-line){text-decoration:underline 1px ${c};text-decoration:underline 1px color-mix(in srgb,${c} 62%,transparent)}`] }, lineOf = () => (LINE[cfg.line] ? cfg.line : 'off');
  function hlPaint(c) { const s = D.getElementById('ggdoc-hl'); if (!s || !c || c + lineOf() === hlC) return; hlBase = c; hlC = c + lineOf(); s.textContent = `${LINE[lineOf()][1](c)}::highlight(ggdoc-cue){color:rgba(128,128,128,.6);text-decoration:none}::highlight(ggdoc-gone){color:transparent;text-decoration:none}::highlight(ggdoc-now){background-color:rgba(143,169,200,.28);background-color:color-mix(in srgb,${c} 30%,transparent)}`; }
  const mark = l => { if (!hlNow) return; try { hlNow.clear(); if (l) { let g = l.range; if (g.collapsed && !l.tale && l.turn.isConnected) { const q = linesOf(l.turn)[l.i]; if (q && q.text === l.text) g = l.range = q.range; } hlNow.add(g); } } catch {} };
  // Các lượt của char đang hiện trên màn hình, tính từ trên xuống
  const area = () => { const p = D.querySelector('ms-prompt-box,ms-prompt-input-wrapper'), r = p?.getBoundingClientRect(); return [56, r && r.height && r.top > innerHeight * .4 ? r.top : innerHeight]; };
  const onScreen = () => { const [t, b] = area(); return turns().filter(x => { const r = x.getBoundingClientRect(); return r.height > 0 && r.bottom > t && r.top < b && !isUser(x); }); };
  function veil(turn) {
    if (!hlGone) return; hlGone.clear(); if (!turn) return;
    for (const b of blocks(turn, SKIP).slice(-6)) { const cut = b.str.match(/[\[［【]\s*[@＠][^\]］】\n]{0,60}$/); for (const [x, y] of [...b.who.map(w => [w.a, w.b]), ...(cut ? [[cut.index, b.str.length]] : [])]) try { hlGone.add(rangeOf(b, x, y)); } catch {} if (!cfg.hide) continue; let m; RX_BR.lastIndex = 0; while ((m = RX_BR.exec(b.str))) if (!rxAny.test(m[1]) && tagCues(m[1]).length && /["“「『«„\]］】]\s*$/.test(b.str.slice(0, m.index))) { try { hlGone.add(rangeOf(b, m.index, m.index + m[0].length)); } catch {} } }
  }
  let lined = [], runNow = false;
  function underline() {
    const vis = onScreen(); vis.forEach(hideCues); if (!hlAll || runNow) return; const ls = vis.flatMap(linesOf);
    if (ls.length === lined.length && ls.every((l, i) => l === lined[i]) && hlAll.size >= Math.min(1, ls.length)) return; lined = ls; hlAll.clear(); hlDim?.clear();
    for (const l of ls) { try { hlAll.add(l.range); l.dims.forEach(d => hlDim?.add(d)); } catch {} }
  }
  // Nút ▶: đọc từ câu thoại đầu tiên đang nhìn thấy cho tới hết lượt đó
  function linesHere() {
    const [t, b] = area(), vis = onScreen();
    if (cfg.tale) for (const x of vis) { const st = storyOf(x), i = st.findIndex(l => [...l.range.getClientRects()].some(r => r.height && r.top >= t - 4 && r.top < b - 8)); if (i >= 0) return [st, i]; }
    for (const x of vis) { const ls = linesOf(x), i = ls.findIndex(l => [...l.range.getClientRects()].some(r => r.height && r.top >= t - 4 && r.bottom <= b + 4)); if (i >= 0) return [ls, i]; }
    for (const x of vis.reverse()) { const ls = linesOf(x); if (ls.length) return [ls, 0]; }
    return [[], 0];
  }
  /* ---------- Đọc cả diễn biến: giọng máy đọc lời kể, nhân vật đọc thoại ---------- */
  const tales0 = new WeakMap(), PAR = /^[\s"”’»:–—-]*([（(][^）)]{1,400}[）)])/;
  function storyOf(turn) {
    const ls = linesOf(turn), bs = cache.get(turn)?.bs?.length ? cache.get(turn).bs : blocks(turn, SKIP), key = turn.textContent.length + '|' + ls.length + cfg.taleTr, c = tales0.get(turn); if (c && c.key === key && c.ls === ls && c.out.every(x => x.node.isConnected)) return c.out;
    const out = []; let after = null;
    const add = (b, a, z) => {
      const raw = b.str.slice(a, z); let p = 0, cur = 0, m; const rx = /[^.!?…。！？]*[.!?…。！？]+["”’»)）*_\]]*\s*|[^.!?…。！？]+$/g, cut = [];
      while ((m = rx.exec(raw))) { if (m.index + m[0].length - p > 230 && cur > p) { cut.push([p, cur]); p = cur; } cur = m.index + m[0].length; } if (raw.length > p) cut.push([p, raw.length]);
      for (const [x, y] of cut) {
        const text = tidy(raw.slice(x, y).replace(RX_BR, (q, t) => tagCues(t).length ? ' ' : q).replace(/[*_`#|~<>\[\]［］【】{}]/g, ' ').replace(/\p{Extended_Pictographic}|\ufe0f/gu, ' ')).replace(/^[\s,.:;!?…)）–—-]+/, ''); if (!/\p{L}{2}/u.test(text)) continue;
        const o = score(text), lang = rxCJK.test(text) || (rxCyr.test(text) && !o.vi) ? '' : o.vi || !topOf(o) ? 'vi' : topLang(o); if (!lang) continue;
        out.push({ tale: true, text, lang, turn, node: b.nodes[0].n, before: '', after: '', prev: '', tr: '', dims: [], range: rangeOf(b, a + x, a + y) });
      }
    };
    bs.forEach((b, bi) => {
      if (b.el.closest('table,ms-thought-chunk')) return; let at = 0; const mine = ls.filter(l => l.bi === bi);
      const tr = pos => { const m = after && after.lang !== 'vi' && b.str.slice(pos).match(PAR); if (!m) return pos; const z = pos + m[0].length; if (cfg.taleTr && !after.vp) add(b, z - m[1].length + 1, z - 1); return z; };
      if (after) { at = tr(0); after = null; }
      for (const l of mine) { const a = l.a - l.lead.length; if (a > at) add(b, at, a); out.push(l); after = { lang: l.vp ? 'zh' : langOf(l, null), vp: l.vp }; const z = tr(l.b); if (z > l.b) after = null; at = z; if (b.str.slice(at).trim()) after = null; }
      if (at < b.str.length) add(b, at, b.str.length);
    });
    tales0.set(turn, { key, ls, out }); return out;
  }
  // Theme có sẵn giọng và tốc độ đọc thì dùng theo
  const themeVoice = () => { try { return JSON.parse(localStorage.getItem('lmp:st:voice')) || {}; } catch { return {}; } };
  function teller(lang) { const t = themeVoice(), n = +t.rate || 1, own = t.nar, uri = (own && t.nv?.[lang]) || t.voices?.[lang] || ''; return [[Math.min(2.5, Math.max(.5, n * (own ? 1 + (+t.nr || 0) : 1))), Math.min(1.8, Math.max(.5, (+t.pitch || 1) + (own ? +t.np || 0 : 0))), 1], uri]; }
  function tellTurn(t) { const st = storyOf(t); if (st.length) playLines(st); return st.length; }
  /* Nút loa của theme: theme vẫn lo nút, tool đọc thay để Char có giọng riêng */
  W.addEventListener('click', e => {
    const b = cfg.tts && e.isTrusted && e.target instanceof Element && e.target.closest('.lmp-ttsbtn'), t = b && b.closest('ms-chat-turn'); if (!t || isUser(t)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (Q?.ls[0]?.turn === t && state !== 'done' && Q.ls.some(l => l.tale)) return toggle(); if (!tellTurn(t)) toast('Tin này chưa có chữ để đọc.');
  }, true);
  const lamp = () => { const t = busy() ? Q?.ls[Q.i]?.turn : null; for (const b of D.querySelectorAll('.lmp-ttsbtn.is-reading')) if (b.dataset.ggdoc && !t?.contains(b)) { delete b.dataset.ggdoc; b.classList.remove('is-reading'); } const b = t && t.querySelector('.lmp-ttsbtn'); if (b && !b.dataset.ggdoc) { b.dataset.ggdoc = '1'; b.classList.add('is-reading'); } };

  let moved = 0, hlT = 0;
  D.addEventListener('scroll', () => { moved = 4; clearTimeout(hlT); hlT = setTimeout(underline, 200); }, { capture: true, passive: true });
  const lineAt = (t, e) => linesOf(t).find(x => [...x.range.getClientRects()].some(r => e.clientX >= r.left - 3 && e.clientX <= r.right + 3 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4));
  // Có cách phát dần thì xin cả cụm câu liền hơi; AI còn đang viết thì chỉ xin câu đầu cho chắc
  const oneShot = (l, v) => { const a = actOf(l, v), p = pieces(a.rich); return p.length === 1 ? { text: p[0], st: a.st || 0, rest: a.rest || [], w: [[...l.text].length + 3] } : null; };
  const flows = x => !!x && !!x.text && (x.st || 0) < 2 && !(x.rest || []).length;
  const ahead = async (l, solo) => { const v = voiceOf(l), lang = langOf(l, v); if (!useFish(v) || isExt(v.id) || Date.now() < fishRest) return; if (l.turn) { const all = linesOf(l.turn); if (await recall(all, l.i, all.length - 1, v, lang)) return; } if (canFlow() && pipeOk(v)) { const all = l.turn ? linesOf(l.turn) : [l], u = solo ? null : unitOf(all, l.i, cfg.follow ? all.length - 1 : l.i), x = u?.text ? u : oneShot(l, v); if (flows(x)) { voiceSrc(x.text, lang, v, 1, true).catch(() => {}); return; } } headFirst(actOf(l, v).rich, lang).slice(0, 2).forEach((p, i) => fishClip(p, lang, v.id, !i).catch(() => {})); };
  let downT = 0; const undown = () => { clearTimeout(downT); downT = 0; };
  D.addEventListener('pointerdown', e => {
    undown(); if (!e.isTrusted || busy() || !(e.target instanceof Element) || e.target.closest('button,a,textarea,input,select,[role="button"],summary')) return; const t = e.target.closest('ms-chat-turn'); if (!t || isUser(t)) return;
    const l = lineAt(t, e); if (l) downT = setTimeout(async () => { downT = 0; const all = linesOf(t); if (cfg.follow && await coverOf(all, l.i, all.length - 1)) return; if (!busy()) ahead(l); }, 45);
  }, { capture: true, passive: true }); D.addEventListener('scroll', undown, { capture: true, passive: true });
  // Chạm vào câu thoại để nghe
  D.addEventListener('click', e => {
    if (!e.isTrusted || e.defaultPrevented) return; const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest('button,a,textarea,input,select,[contenteditable="true"],[role="button"],summary')) return;
    const t = el.closest('ms-chat-turn'); if (!t || isUser(t) || (getSelection() && !getSelection().isCollapsed)) return;
    const ls = linesOf(t), l = ls.find(x => [...x.range.getClientRects()].some(r => e.clientX >= r.left - 3 && e.clientX <= r.right + 3 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4));
    if (!l) return; if (Q && Q.ls[Q.i] === l && state !== 'done') return toggle();
    if (cfg.tale && cfg.follow) { const st = storyOf(t), k = st.indexOf(l); if (k >= 0) return playLines(st, k); }
    playLines(ls, l.i, cfg.follow ? ls.length - 1 : l.i);
  });

  /* ---------- Gọi điện: thoại hiện tới đâu phát tới đó ---------- */
  /* Bạn đang trong mạch nghe thì câu thoại đầu của lượt mới được tạo sẵn ngay khi Char viết xong câu đó */
  let heard = load('heard', 0); const early = new WeakSet();
  function preload(t, writing) {
    if (!cfg.pre || !key || !t || early.has(t) || D.hidden || Date.now() < fishRest || Date.now() - heard > 1728e5) return; const l = linesOf(t)[0]; if (!l || (writing && !ready(l, cache.get(t)?.bs || []))) return;
    early.add(t); ahead(l, writing);
  }
  /* Đang nghe đều và dùng bản miễn phí thì tạo sẵn cả lượt, lần lượt từng đoạn, để chạm câu nào cũng có tiếng ngay.
     Lâu chưa nghe, bản trả tiền, hoặc hôm nay đã chạm giới hạn thì chỉ tạo sẵn đoạn đang nhìn. */
  let fillGen = 0, fillT = null, fillKey = '', talkAt = 0;
  const calm = t => cfg.pre && key && t.isConnected && !D.hidden && !running() && Date.now() >= fishRest && Date.now() - talkAt > 15000;
  /* Mọi câu đang hiện trên màn hình, câu gần giữa màn hình xếp trước, dù thuộc lượt nào */
  function inView() {
    const [top, bot] = area(), mid = (top + bot) / 2, out = []; for (const t of onScreen()) for (const l of linesOf(t)) { if (l.tale) continue; const r = l.range.getBoundingClientRect(); if (r.height && r.bottom > top && r.top < bot) out.push({ t, i: l.i, d: Math.abs((r.top + r.bottom) / 2 - mid) }); }
    return out.sort((a, b) => a.d - b.d);
  }
  /* Làm sẵn theo thứ tự: câu đang hiện, phần còn lại của lượt đó, rồi vài câu ở lượt kề. Bạn lướt đi chỗ khác thì bỏ hàng cũ, làm chỗ mới trước. */
  async function fill(t, eyes) {
    if (!t || !calm(t)) return; watchLat(); const seen = eyes || inView().slice(0, 12), key0 = seen.map(x => x.i).join() + '|' + linesOf(t).length; if (fillT === t && fillKey === key0) return;
    const me = ++fillGen, on = () => me === fillGen && calm(t); fillT = t; fillKey = key0; let miss = false;
    const day = usage()[dayOf()] || {}, lim = (day.lim || []).length, all = cfg.model === FREE && Date.now() - heard < 1728e5 && !lim && (day.c || 0) < 900, chains = new Map(), todo = [], had = new Set();
    const of = x => { if (!chains.has(x)) { const ls = linesOf(x); chains.set(x, { ls, us: cfg.follow ? chainOf(ls, ls.length - 1) : ls.map((_, k) => unitOf(ls, k, k)) }); } return chains.get(x); };
    const add = (x, u) => { if (!u || had.has(u)) return; had.add(u); todo.push([of(x).ls, u]); };
    for (const x of seen) add(x.t, of(x.t).us.find(u => x.i >= u.i && x.i <= u.j));
    if (!todo.length) add(t, of(t).us[0]); if (!all) todo.splice(1); else if (crowded()) todo.splice(5);
    else { const { us } = of(t), at = Math.max(0, us.findIndex(u => had.has(u))); for (const u of [...us.slice(at), ...us.slice(0, at).reverse()].slice(0, 24)) add(t, u);
      if ((day.c || 0) < 400) { const ts = turns().filter(x => !isUser(x)), n = ts.indexOf(t); if (ts[n - 1]) of(ts[n - 1]).us.slice(-4).reverse().forEach(u => add(ts[n - 1], u)); if (ts[n + 1]) of(ts[n + 1]).us.slice(0, 4).forEach(u => add(ts[n + 1], u)); } }
    try {
      const duty = todo.entries(), run1 = async () => { for (const [n, [ls, u]] of duty) {
        if (!on()) { miss = true; return; } while (Q && (state === 'load' || state === 'play')) { await new Promise(z => setTimeout(z, 500)); if (!on()) { miss = true; return; } }
        if (!useFish(u.v) || isExt(u.v.id)) continue; { let had1 = true; for (let q = u.i; had1 && q <= u.j; q++) had1 = !!(await recall(ls, q, ls.length - 1, u.v, u.lang)); if (had1) continue; } if (u.text && u.j > u.i) { let full = true; for (let q = u.i; full && q <= u.j; q++) for (const z of soloKeys(ls[q], u.v, u.lang)) if (!(await started(z.k))) { full = false; break; } if (full) continue; } const x = u.text ? u : oneShot(ls[u.i], u.v), ts = x ? [x.text] : pieces(actOf(ls[u.i], u.v).rich);
        if (!canFlow() && !u.text) ts.splice(0, ts.length, ...headFirst(actOf(ls[u.i], u.v).rich, u.lang));
        for (const y of ts) { const k = keyOf(y, u.lang, u.v.id); if (await haveClip(k)) continue; if (!on()) { miss = true; return; } try { if (!n && x && canFlow() && pipeOk(u.v) && flows(x)) { await voiceSrc(y, u.lang, u.v, 1, true); const p = pipes.get(k); for (let z = 0; p && !p.done && z < 200; z++) await new Promise(q => setTimeout(q, 150)); } else { if (!n) setTimeout(() => on() && promote(k), 60); await fishClip(y, u.lang, u.v.id, false); } } catch { miss = true; return; } }
      } };
      await Promise.all(Array.from({ length: crowded() ? 1 : Math.max(1, BACK) }, run1));
    } finally { if (me === fillGen && miss) { fillT = null; fillKey = ''; } }
  }
  const rich = () => cfg.pre && key && !fishCut() && cfg.model === FREE && cfg.flow && cfg.follow && !cfg.tale && !D.hidden && Date.now() >= fishRest && Date.now() - heard < 864e5 && Date.now() - talkAt > 15000 && !(usage()[dayOf()]?.lim || []).length;
  const sent = new WeakMap();
  /* Fish lâu thì từng giây đều quý: char viết xong câu nào gửi ngay câu đó, không đợi gom đủ cụm */
  const early1 = () => jammed() && BACK > 1 && !canFlow();
  const soloKeys = (l, v, lang) => headFirst(actOf(l, v).rich, lang).map(p => ({ p, k: keyOf(p, lang, v.id) }));
  const started = async k => jobs.has(k) || haveClip(k);
  /* Cụm chưa có mà câu lẻ đã có hoặc đang tạo thì đọc câu lẻ, khỏi tạo lại từ đầu */
  /* Câu này nằm giữa một cụm đã có hoặc đang tạo thì dùng luôn cụm đó, trừ khi câu lẻ đã xong */
  async function covered(ls, i, end) { const w = chainOf(ls, end).find(x => i >= x.i && i <= x.j); if (!w?.text || w.i >= i || !useFish(w.v) || isExt(w.v.id) || !(await started(keyOf(w.text, w.lang, w.v.id)))) return null; if (!(await haveClip(keyOf(w.text, w.lang, w.v.id)))) { let all = true; for (const x of soloKeys(ls[i], w.v, w.lang)) if (!(await haveClip(x.k))) all = false; if (all) return null; } return w; }
  async function unitBest(ls, i, end) {
    const u = unitOf(ls, i, end); if (!u.text || !useFish(u.v) || isExt(u.v.id) || await started(keyOf(u.text, u.lang, u.v.id))) return u;
    for (const x of soloKeys(ls[i], u.v, u.lang)) if (!(await started(x.k))) return u; return { i, j: i, v: u.v, lang: u.lang, text: '' };
  }
  function fillSolo(t) {
    const ls = linesOf(t), bs = cache.get(t)?.bs || []; let n = 0; while (n < ls.length && ready(ls[n], bs)) n++; const had = sent.get(t) || new Set(); sent.set(t, had);
    for (let i = 0; i < Math.min(n, 12); i++) { const l = ls[i], k = 's' + l.text; if (had.has(k)) continue; had.add(k); const v = voiceOf(l); if (l.tale || !useFish(v) || isExt(v.id)) continue; const lang = langOf(l, v); for (const x of soloKeys(l, v, lang)) fishClip(x.p, lang, v.id, false).catch(() => {}); if (!i) { const k0 = soloKeys(l, v, lang)[0]?.k; setTimeout(() => k0 && promote(k0), 60); } }
    return true;
  }
  /* Câu đầu của lượt mới là câu bạn chạm trước nhất: bỏ hết việc làm sẵn cho lượt cũ, gửi nó trước */
  const led = new WeakSet();
  function lead(t) {
    if (led.has(t) || usual() < 9000 || canFlow()) return; const l = linesOf(t)[0]; if (!l || l.tale || !ready(l, cache.get(t)?.bs || [])) return; led.add(t);
    const v = voiceOf(l), lang = langOf(l, v); if (!useFish(v) || isExt(v.id)) return; const ks = soloKeys(l, v, lang); fillGen++; fillT = null; clearWay(ks.map(x => x.k)); ks.forEach(x => fishClip(x.p, lang, v.id, false).catch(() => {})); setTimeout(() => ks[0] && promote(ks[0].k), 60);
  }
  function fillLive(t) {
    if (t && !Q && rich()) { lead(t); if (early1()) return fillSolo(t); }
    if (!t || Q || !rich()) return false; const ls = linesOf(t), bs = cache.get(t)?.bs || []; let n = 0; while (n < ls.length && ready(ls[n], bs)) n++; if (!n) return true;
    const had = sent.get(t) || new Set(); sent.set(t, had);
    for (const u of chainOf(ls, n - 1)) {
      if (u.j >= n - 1 || had.has(u.i) || had.size > 7) continue; had.add(u.i); if (!useFish(u.v) || isExt(u.v.id)) continue;
      for (const y of u.text ? [u.text] : headFirst(actOf(ls[u.i], u.v).rich, u.lang)) fishClip(y, u.lang, u.v.id).catch(() => {});
    }
    return true;
  }
  let restK = '', restN = 0; const eyed = new WeakSet();
  function eyeAhead() {
    if (!cfg.pre || !key || fishCut() || D.hidden || Q || open || running() || Date.now() < fishRest || Date.now() - heard > 1728e5) { restK = ''; restN = 0; return; }
    if (cfg.tale) { const [ls, i] = linesHere(), l = ls[i]; if (l?.turn && !l.tale && !eyed.has(l.turn)) { eyed.add(l.turn); ahead(l); } return; }
    const eyes = inView().slice(0, 12), l = eyes[0]; if (!l) { restK = ''; restN = 0; return; }
    const k = eyes.map(x => x.i + linesOf(x.t)[x.i]?.text.slice(0, 12)).sort().join('|'); if (k !== restK) { restK = k; restN = 0; return; } restN++; fill(l.t, eyes);
  }
  let live = null, idle = null;
  const freshFrom = t => idle && idle.t === t && idle.n && t.textContent.startsWith(idle.head) ? idle.n : 0;
  const pickTel = (ls, from) => ls.filter(l => l.i >= from && (cfg.auto || l.call));
  // Câu đã viết trọn (và bản dịch cũng đã xong) thì mới đọc
  function ready(l, bs) {
    const rest = bs[l.bi].str.slice(l.b), nx = bs[l.bi + 1]; if (/[（(][^）)]*$/.test(rest) && !nx) return false;
    if (nx) return !(l.bi + 2 >= bs.length && /^\s*[（(][^）)]*$/.test(nx.str)); return /[）)]/.test(rest) || rest.trim().length > 24;
  }
  function liveTick(t) {
    if (!cfg.call || !t || live?.dead || (cfg.auto && cfg.tale)) return; const from = freshFrom(t), { ls } = markCalls(t), bs = cache.get(t)?.bs || [], use = [];
    for (const l of pickTel(ls, from)) { if (!ready(l, bs)) break; use.push(l); }
    if (!live) { if (!use.some(l => l.call) || (!vkey && use.some(l => isVN(voiceOf(l)?.id)))) return; const me = live = { t }; playLines(use, 0, use.length - 1); if (Q) { Q.live = me; Q.grow = true; Q.end = use.length - 1; } return; }
    if (live.t !== t || !Q || Q.live !== live) { live.dead = true; return; } grow(use);
  }
  function grow(use) { const z = Q.ls[Q.ls.length - 1].i, add = use.filter(l => l.i > z); if (add.length) { Q.ls.push(...add); Q.end = Q.ls.length - 1; setState(state); } }
  function endLive(t) {
    const me = live; live = null; if (!Q || Q.live !== me) return; const { ls } = markCalls(t); if (me.t === t) { grow(pickTel(ls, 0)); for (const l of Q.ls) if (ls[l.i]?.text === l.text) { l.range = ls[l.i].range; l.node = ls[l.i].node; l.tr = ls[l.i].tr; } } Q.live = null; mark(state === 'load' || state === 'play' ? Q.ls[Q.i] : null);
  }
  const callOn = () => { const t = lastModel(); return t ? markCalls(t).st.on : !!(calls[cid]?.on ?? mkOf().all); };

  /* ---------- Theo dõi chat ---------- */
  const lastModel = () => { const ts = turns(); for (let i = ts.length - 1; i >= 0 && i > ts.length - 6; i--) if (!isUser(ts[i]) && shown(ts[i])) return ts[i]; return null; };
  let seenRun = false, sig = '', still = 0, tick = 0, spoken = '';
  function scanTags() {
    let l = [], sys = ''; for (const ta of D.querySelectorAll('ms-system-instructions textarea, ms-system-instructions-panel textarea, textarea[aria-label*="system instructions" i]')) { l = l.concat(parseTags(ta.value)); if (ta.value.length > sys.length) sys = ta.value; }
    const ts = turns(); for (const t of ts.slice(0, 3)) l = l.concat(parseTags(t.textContent)); if (l.length) mergeTags(l);
    // Không thấy mục System instructions thì thử lượt đầu, nếu người dùng dán cả thẻ nhân vật vào đó
    if (!sys && !pers[cid] && ts[0] && isUser(ts[0]) && ts[0].textContent.length > 1200) sys = ts[0].innerText;
    if (sys || sysText) { learnPersona(sys || sysText); learnCall(sys || sysText); }
  }
  /* Cùng nhân vật, chat khác hoặc tài khoản khác: lấy lại giọng người dùng đã chọn lần gần nhất */
  let carS = '';
  let nmT = '', nmM = new Map();
  function nameIn(n, tx) { if (tx !== nmT) { nmT = tx; nmM = new Map(); } if (!tx.includes(n)) return false; let y = nmM.get(n); if (y === undefined) nmM.set(n, y = nameIn0(n, tx)); return y; }
  function nameIn0(n, tx) {
    if (n.length < 2 || n === ALL) return false; const e = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (rxCJK.test(n)) return tx.split(n).length > 2;
    if (!/^\p{Lu}/u.test(n) || (tx.match(new RegExp(`(?<![\\p{L}\\d])${e}(?![\\p{L}\\d])`, 'gu')) || []).length < 2) return false;
    // "Anh", "Mai" đứng đầu câu chưa chắc là tên: phải có lần viết hoa giữa câu, và không có lúc nào viết thường
    return new RegExp(`[\\p{Ll},]\\s+${e}(?![\\p{L}\\d])`, 'u').test(tx) && !new RegExp(`(?<![\\p{L}\\d])${e.toLowerCase()}(?![\\p{L}\\d])`, 'u').test(tx);
  }
  function carry(ts) {
    if (draft || !ts.length) return; const kn = cid === 'new_chat' && !sysText ? [] : (pers[cid]?.names || []).flat().map(norm), ms = ts.slice(-6).filter(t => !isUser(t));
    const sg = [cid, kn.join(), ts.length, ms.at(-1)?.textContent.length, chats[cid]?.t].join('|'); if (sg === carS) return; carS = sg;
    const from = Object.entries(load('chats', {})).filter(([k]) => k !== cid).sort((a, b) => b[1].t - a[1].t).flatMap(([k, c]) => (c.voices || []).filter(v => v.src === 'me' && v.id).map(v => [k, v])); if (!from.length) return;
    const tx = ms.map(t => { const ps = [...t.querySelectorAll('p,li')].filter(x => !x.closest('ms-thought-chunk')); return (ps.length ? ps.map(x => x.textContent).join('\n') : t.textContent).normalize('NFC'); }).join('\n').slice(-20000), cur = voices().slice(), got = [];
    for (const [k, v] of from) {
      if (cur.length > 20 || same(v.names, dels[cid] || [])) continue; const all = v.names[0] === ALL;
      if (all ? cur.length || !kn.length || !(pers[k]?.names || []).flat().some(n => kn.includes(norm(n))) : !v.names.some(n => kn.includes(norm(n)) || nameIn(n, tx))) continue;
      const i = cur.findIndex(c => same(c.names, v.names)); if (i >= 0 && (cur[i].src !== 'prompt' || !altsOf(v).some(a => altsOf(cur[i]).some(b => b.id === a.id)) || cur[i].id === v.id)) continue;
      const w = { ...v, alts: altsOf(v).map(a => ({ ...a })) }; if (i >= 0) cur[i] = w; else cur.push(w); got.push(all ? 'chat này' : v.names[0]);
    }
    if (!got.length) return; setVoices(cur); if (open && view === 'home') renderSheet(); toast(`Đã dùng lại giọng bạn từng chọn cho ${got.slice(0, 3).join(', ')}.`, false, false, true);
  }
  let lastRun = 0;
  function route() {
    const n = chatId(); if (n === cid) return; const old = cid; cid = n; const born = old === 'new_chat' && ((firstTurn && firstTurn.isConnected) || Date.now() - lastRun < 180000);
    if (born && chats.new_chat && !chats[n]) { chats[n] = chats.new_chat; delete chats.new_chat; save('chats', chats); }
    else if (!born) { seenRun = false; stop(); sysText = ''; live = idle = force = null; }
    if (born && calls.new_chat && !calls[n]) { calls[n] = calls.new_chat; delete calls.new_chat; save('calls', calls); }
    if (born && dels.new_chat && !dels[n]) { dels[n] = dels.new_chat; delete dels.new_chat; save('dels', dels); }
    if (born && pers.new_chat && !pers[n]) { pers[n] = pers.new_chat; delete pers.new_chat; save('pers', pers); }
    sig = ''; renderSheet();
  }
  let easeAt = 0;
  function beat() {
    route(); tick++; yieldFab(); if (tick % 2 === 0) eyeAhead(); const ts = turns(); if (!firstTurn || !firstTurn.isConnected) firstTurn = ts[0] || null;
    const run = running(); if (run !== runNow) { runNow = run; lined = []; if (run) { hlAll?.clear(); hlDim?.clear(); } else moved = Math.max(moved, 1); } if (run) { seenRun = true; lastRun = Date.now(); const t0 = performance.now(); if (t0 >= easeAt) { const m = lastModel(); veil(m); liveTick(m); if (m && m !== idle?.t && !fillLive(m)) preload(m, true); const t1 = performance.now(); easeAt = t1 + Math.min(2000, (t1 - t0) * 10); } return; } else if (hlGone?.size) veil(null);
    if (!run && (tick % 12 === 1 || (tick % 4 === 1 && D.querySelector('ms-system-instructions textarea,ms-system-instructions-panel textarea,textarea[aria-label*="system instructions" i]')))) scanTags();
    if (!run && tick % 4 === 2) carry(ts);
    const t = lastModel(), s = t ? t.textContent.length + '|' + t.textContent.slice(-60) + '|' + ts.length : '';
    // Chữ của lượt cũ có thể hiện ra trễ sau khi lướt tới
    if (moved > 0 || tick % 6 === 0) { moved--; if (!run) underline(); }
    if (s !== sig) { sig = s; still = 0; return; }
    if (run || ++still !== 2) return;
    underline(); const from = t ? freshFrom(t) : 0;
    if (t) { idle = { t, head: t.textContent.slice(0, 80), n: linesOf(t).length }; if (cfg.call) { const { st } = markCalls(t); if (!!calls[cid]?.on !== st.on || (st.on && (calls[cid]?.who || '') !== st.who)) putCall({ on: st.on, who: st.who }); } }
    if (!seenRun) return; seenRun = false; if (t && rich()) { const g = t; setTimeout(() => { if (onScreen().includes(g)) fill(g); else preload(g); }, 60); } else preload(t);
    if (live) { endLive(t); spoken = s; return; }
    if (t && from && linesOf(t).length <= from && !cfg.tale) return;   // lượt này không có câu mới
    if (t && cfg.call && spoken !== s) { const { ls } = markCalls(t), use = pickTel(ls, from); if (use.some(l => l.call)) { spoken = s; if (cfg.auto && cfg.tale) tellTurn(t); else playLines(use); return; } }
    if (!t || !cfg.auto || spoken === s) return; spoken = s; if (cfg.tale) { tellTurn(t); return; }
    const ls = linesOf(t); if (ls.length) playLines(ls, 0, ls.length - 1, true);
  }
  let beats = 0;
  D.addEventListener('visibilitychange', () => { if (D.hidden) flush(); else { sync(); inbox(); } });
  W.addEventListener('pagehide', () => flush());
  function inbox() {
    if (D.hidden) return; if (beats++ % 4 === 0 && !draft) sync();
    const nk = load('newkey', null); if (nk) { save('newkey', null); if (Date.now() - nk.t < 36e5) { flush(); draft = null; save('pend', null); view = 'fish'; if (!open) openSheet(true); tryKey(nk.k); } }
    const v = load('inbox', null); if (!v) return; save('inbox', null); if (Date.now() - v.t > 36e5 || !/^[0-9a-f]{32}$/.test(v.id)) return;
    const a = { id: v.id, name: cleanName(v.name), g: GEN[v.g] ? v.g : '' }, vs = voices();
    const pd = load('pend', null); if (!draft && pd && pd.cid === cid && Date.now() - pd.t < 36e5) { draft = pd.draft; if (draft.i >= vs.length) draft.i = -1; view = 'edit'; } save('pend', null);
    if (draft && (view === 'edit' || view === 'lib')) { addAlt(a); view = 'edit'; if (!open) openSheet(true); else renderSheet(); }
    else if (vs.length < 2) { startDraft(vs.length ? 0 : -1); addAlt(a); openSheet(true); }
    else { picked = a; view = 'pick'; openSheet(true); }
  }
  setInterval(beat, 500); setInterval(inbox, 1000);

  /* ---------- Ảnh nhân vật: ảnh tự chọn, không có thì lấy avatar của theme, không có nữa thì chữ cái ---------- */
  const IMG = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
  const themePic = () => { const e = D.documentElement; if (!/(?:^| )a(?: |$)/.test(e.getAttribute('data-lmp-av') || '')) return ''; const m = e.style.getPropertyValue('--lmp-av-ai').match(/^\s*url\(["']?(.+?)["']?\)\s*$/); return m && IMG.test(m[1]) ? m[1] : ''; };
  let pics = load('pics', {});                // { 'idChat|tên': ảnh }
  const picKey = n => cid + '|' + norm(n);
  function ownPic(ns) { for (const n of ns) if (pics[picKey(n)]) return pics[picKey(n)]; for (const n of ns) { if (n === ALL) continue; const k = Object.keys(pics).find(x => x.endsWith('|' + norm(n))); if (k) return pics[k]; } return ''; }
  // Theme chỉ có một ảnh cho cả chat: chat nhiều nhân vật thì dành cho người có tên ở đầu trang
  function fromTheme(ns) { const p = themePic(); if (!p) return ''; const vs = voices(); return !vs.length || ns[0] === ALL || (vs.length === 1 && vs[0].names.some(a => ns.some(b => norm(a) === norm(b)))) || ns.some(n => n && nameRx(n).test(norm(D.title))) ? p : ''; }
  const picOf = ns => ownPic(ns) || fromTheme(ns);
  function setPic(ns, p) { pics = load('pics', {}); for (const n of ns) delete pics[picKey(n)]; if (p) pics[picKey(ns[0])] = p; else for (const n of ns) for (const k of Object.keys(pics)) if (n !== ALL && k.endsWith('|' + norm(n))) delete pics[k]; const ks = Object.keys(pics); for (const k of ks.slice(0, Math.max(0, ks.length - 80))) delete pics[k]; save('pics', pics); }
  const shrink = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.onload = () => { const w = i.naturalWidth, z = i.naturalHeight, q = Math.min(w, z), c = D.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - q) / 2, z > w ? (z - q) * .2 : 0, q, q, 0, 0, 192, 192); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .86)); }; i.src = u; });

  /* ---------- Giao diện ---------- */
  const h = (t, a = {}, ...c) => { const e = D.createElement(t); for (const [k, v] of Object.entries(a)) { if (k[0] === 'o' && k[1] === 'n') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...c.filter(x => x != null && x !== false)); return e; };
  // Mỗi hình: nét vẽ, sau dấu | là phần tô đặc
  const PATH = { say: 'M16.2 8.8a4.6 4.6 0 0 1 0 6.4M18.9 6.2a8.4 8.4 0 0 1 0 11.6|M8.6 4.6c.6 4.6 2 6.5 5.4 7.4-3.4.9-4.8 2.8-5.4 7.4-.6-4.6-2-6.5-5.4-7.4 3.4-.9 4.8-2.8 5.4-7.4z', play: '|M9 6.2v11.6l9-5.8z', pause: 'M9 7v10M15 7v10', prev: 'M7 7v10|M18 6.8v10.4L9.8 12z', wait: 'M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8M16 4c0 5-8 5-8 8s8 3 8 8', next: 'M17 7v10|M6 6.8v10.4l8.2-5.2z', x: 'M7 7l10 10M17 7L7 17', back: 'M14 6l-6 6 6 6', go: 'M10 6l6 6-6 6', heart: 'M12 19.2S4.8 15 4.8 9.7A3.7 3.7 0 0 1 12 8a3.7 3.7 0 0 1 7.2 1.7C19.2 15 12 19.2 12 19.2z', heartOn: '|M12 19.2S4.8 15 4.8 9.7A3.7 3.7 0 0 1 12 8a3.7 3.7 0 0 1 7.2 1.7C19.2 15 12 19.2 12 19.2z', del: 'M6 7.5h12M10 7.5V5h4v2.5M8 7.5l.8 11h6.4l.8-11', tel: 'M7.2 4.8h2.6l1.3 3.6-1.8 1.4a9.5 9.5 0 0 0 4.9 4.9l1.4-1.8 3.6 1.3v2.6a1.9 1.9 0 0 1-2 1.9A13.2 13.2 0 0 1 5.3 6.8a1.9 1.9 0 0 1 1.9-2z', book: 'M12 7.200C10 5.600 7.500 5 4 5v13c3.500 0 6 .6 8 2.200 2-1.600 4.500-2.200 8-2.200V5c-3.500 0-6 .6-8 2.200zM12 7.200v13', eye: 'M4 4l16 16M9.9 5.7A9.6 9.6 0 0 1 12 5.5c5 0 8 4.6 8.8 6.5a13 13 0 0 1-2.6 3.6M6.2 7.4A13.4 13.4 0 0 0 3.2 12c.8 1.9 3.8 6.5 8.8 6.5a9 9 0 0 0 3.6-.8M10.2 10.3a2.5 2.5 0 0 0 3.5 3.5', cam: 'M4 8h3l2-2.8h6L17 8h3v10.800H4zM12 16.400a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z', redo: 'M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4.5v3.4h-3.4', gear: 'M4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20M15 5.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 13.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z', find: 'M12 5v3M12 16v3M5 12h3M16 12h3M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', up: 'M6 14.5l6-6 6 6', plus: 'M12 5.5v13M5.500 12h13', check: 'M6 12.500l4 4 8-9', search: 'M10.800 5.200a5.600 5.600 0 1 0 0 11.200 5.600 5.600 0 0 0 0-11.200zM15 15l4 4', link: 'M10 14l4-4M8.500 11.500l-2 2a3 3 0 0 0 4.200 4.200l2-2M15.500 12.500l2-2a3 3 0 0 0-4.200-4.200l-2 2', mask: 'M5.500 6.500c4.300 1.500 8.700 1.500 13 0v5.500c0 4.200-3 6.800-6.500 7.500-3.500-.7-6.500-3.300-6.500-7.500zM8.800 10.800h1.800M13.400 10.800h1.800M9.300 14.200c1.700 1.400 3.700 1.400 5.400 0', fish: 'M3.800 12c3-4.600 8.600-5 12.200-1l4.200-3v8L16 13c-3.600 4-9.200 3.600-12.200-1zM8.300 11.300v.2', pen: 'M5 19l1-4 9.500-9.500 3 3L9 18zM13.500 7.500l3 3', phone: 'M8.500 4h7a1.500 1.500 0 0 1 1.500 1.500v13a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 18.500v-13A1.500 1.500 0 0 1 8.500 4zM11 17h2', flow: 'M4.500 7h11M4.500 12h7M4.500 17h5|M14.500 12.500v7l5.500-3.500z', chart: 'M6 18.500v-5M12 18.500v-12M18 18.500v-8', auto: 'M12 4.500a7.500 7.500 0 1 0 7.500 7.500M12 8v4.200l2.800 1.800M16 4.500h3.500V8', star: '|M12 3c.8 6 2.8 8.2 9 9-6.2.8-8.2 3-9 9-.8-6-2.8-8.2-9-9 6.2-.8 8.2-3 9-9z' };
  const NS = 'http://www.w3.org/2000/svg';
  const icon = n => { const s = D.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); PATH[n].split('|').forEach((d, i) => { if (!d) return; const p = D.createElementNS(NS, 'path'); p.setAttribute('d', d); if (i) p.setAttribute('class', 'f'); s.append(p); }); return s; };
  const bars = () => h('span', { class: 'eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  /* Có Celestial Post thì mọi màu, font, độ sáng lấy từ biến của theme (đổi preset là đổi theo ngay).
     Không có thì dùng bảng màu đêm / sương riêng. Tên biến ở đây bắt đầu bằng --g- để không đè lên biến của theme. */
  const CSSTXT = `
:host{all:initial}*{box-sizing:border-box;margin:0}
.r{--g-bg:#fbfcfe;--g-soft:#e9eef5;--g-ink:#2b3644;--g-dim:#5c6a7b;--g-line:#cfd9e5;--g-ac:#4d6c90;--g-on:#fff;--g-hi:rgba(255,255,255,.8);--g-sh:70 88 112;--g-ui:system-ui,"Segoe UI",Roboto,sans-serif;--g-tt:"Cormorant Garamond","Playfair Display",Georgia,serif;--g-bad:#a83a2c;font:16px/1.45 var(--g-ui);color:var(--g-ink)}
*{--g-stars:radial-gradient(circle at 47% 26px,var(--g-ac) .8px,transparent 1.4px),radial-gradient(circle at 56% 44px,color-mix(in srgb,var(--g-ac) 60%,transparent) .6px,transparent 1.2px),radial-gradient(circle at 64% 18px,color-mix(in srgb,var(--g-ink) 80%,transparent) 1px,transparent 1.8px),radial-gradient(circle at 71% 38px,var(--g-ac) .7px,transparent 1.3px),radial-gradient(circle at 80% 24px,color-mix(in srgb,var(--g-ac) 55%,transparent) .6px,transparent 1.2px)}
.r.dark{--g-bg:#1b1f25;--g-soft:#2c333c;--g-ink:#d7e0ea;--g-dim:#aab6c3;--g-line:#3a444f;--g-ac:#8fa9c8;--g-on:#141e29;--g-hi:rgba(255,255,255,.1);--g-sh:4 8 14;--g-bad:#ff9c8c}
.r.lm{--g-bg:color-mix(in srgb,var(--sky-deep) 5%,color-mix(in srgb,var(--bg-main) 62%,var(--bg-card)));--g-soft:var(--bg-pale);--g-ink:var(--text-normal);--g-dim:var(--text-muted);--g-line:var(--line);--g-ac:var(--sky-deep);--g-on:var(--on-sky);--g-hi:var(--hi);--g-sh:var(--sh);--g-ui:var(--font-ui);--g-tt:var(--font-display)}
button,input,select{font:inherit;color:inherit}button{cursor:pointer;border:0;padding:0;background:none;-webkit-tap-highlight-color:transparent}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--g-ac);outline-offset:2px}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}.f{fill:currentColor;stroke-width:.8}
.glass{background:linear-gradient(152deg,var(--g-hi),transparent 58%),color-mix(in srgb,var(--g-soft) 58%,transparent);box-shadow:inset 0 1px 1px var(--g-hi),inset 0 0 0 1px color-mix(in srgb,var(--g-ac) 26%,transparent),0 10px 22px -10px rgb(var(--g-sh)/.55),0 2px 5px -1px rgb(var(--g-sh)/.2)}
.orb{position:fixed;z-index:2147483000;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:var(--g-ink);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .18s;will-change:transform}
.orb:before{content:"";position:absolute;inset:0;border-radius:50%;background:color-mix(in srgb,var(--g-bg) 58%,transparent);z-index:-1}.orb:after{content:"";position:absolute;inset:5px;border-radius:50%;border:1px solid color-mix(in srgb,var(--g-ac) 24%,transparent);pointer-events:none}
.orb.hold{transform:scale(.9)}.orb .ring{position:absolute;inset:0;width:46px;height:46px;transform:rotate(-90deg);stroke:var(--g-ac);stroke-width:2;pointer-events:none}.ring circle{transition:stroke-dasharray .35s}
.load .ring{animation:sp 1.1s linear infinite}@keyframes sp{to{transform:rotate(270deg)}}
.eq{display:flex;align-items:center;gap:3px;height:18px}.eq i{width:2.5px;height:16px;border-radius:2px;background:currentColor;transform:scaleY(.35);animation:eq .9s ease-in-out infinite alternate}.eq i:nth-child(2){animation-delay:-.55s}.eq i:nth-child(3){animation-delay:-.25s}@keyframes eq{to{transform:scaleY(1)}}
.card{position:fixed;z-index:2147483000;top:var(--g-top,64px);left:12px;right:12px;margin:auto;max-width:440px;border-radius:26px;overflow:hidden;border:1px solid color-mix(in srgb,var(--g-ac) 30%,transparent);background:linear-gradient(152deg,var(--g-hi),transparent 46%),var(--g-bg);box-shadow:0 18px 36px -18px rgb(var(--g-sh)/.7),0 3px 9px -4px rgb(var(--g-sh)/.3)}.card.new{animation:dn .24s cubic-bezier(.22,1,.36,1)}@keyframes dn{from{opacity:0;transform:translateY(-8px)}}
.line{height:1px;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--g-ac) 70%,transparent) 50%,transparent)}
.cr{display:flex;align-items:center;gap:2px;padding:7px 6px 7px 8px}.md{position:relative;width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;color:var(--g-ink)}
.ct{flex:1;min-width:0;min-height:44px;padding:0 4px 0 10px;text-align:left}.ct b{display:flex;align-items:baseline;font:600 17px/1.25 var(--g-tt);letter-spacing:.01em;white-space:nowrap}.ct em{font-style:normal;min-width:0;overflow:hidden;text-overflow:ellipsis}.ct small{flex:none;font:400 13px var(--g-ui);color:var(--g-dim);margin-left:7px}.ct>span{display:block;font-size:14.5px;color:var(--g-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ib{width:40px;height:44px;display:grid;place-items:center;border-radius:14px;color:var(--g-ink);flex:none}.ib:active{background:color-mix(in srgb,var(--g-ac) 18%,transparent)}.ib:disabled,.pc button:disabled{opacity:.3}
.hair{height:2px;background:color-mix(in srgb,var(--g-line) 60%,transparent)}.hair i{display:block;height:100%;background:var(--g-ac);transition:width .3s}
.pn{display:flex;align-items:center;padding:8px 6px 0 18px}.pn div{flex:1;min-width:0}.pn b{display:block;font:600 21px/1.2 var(--g-tt);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pn small{display:block;font-size:13.5px;color:var(--g-dim)}
.px{padding:8px 18px 4px;max-height:38vh;overflow:auto;scrollbar-width:thin}.px p{font-size:19px;line-height:1.55;overflow-wrap:anywhere}.px p+p{font-size:15px;line-height:1.5;color:var(--g-dim);margin-top:5px}
.dots{display:flex;gap:3px;padding:0 18px}.dots button{flex:1;min-width:0;height:30px;display:grid;align-items:center}.dots button:before{content:"";height:4px;border-radius:2px;background:var(--g-line)}.dots .was:before{background:color-mix(in srgb,var(--g-ac) 55%,var(--g-line))}.dots .now:before{background:var(--g-ac);height:6px;border-radius:3px}.card .hair.in{margin:14px 18px 12px;height:4px;border-radius:2px;overflow:hidden}
.pc{display:flex;align-items:center;justify-content:space-between;padding:0 12px 14px}.pc button{width:58px;height:52px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:12.5px;color:var(--g-ink)}.pc button:active{background:color-mix(in srgb,var(--g-ac) 18%,transparent)}.pc small{font-size:12.5px;color:var(--g-dim);white-space:nowrap}.pc .skip svg{width:25px;height:25px}.pc .go{width:62px;height:62px;border-radius:50%;background:var(--g-ac);color:var(--g-on);box-shadow:0 12px 22px -12px var(--g-ac),inset 0 1px 1px rgb(255 255 255/.3)}.pc .go:active{background:var(--g-ac);transform:scale(.95)}.pc .go svg{width:29px;height:29px;stroke-width:2}
.back{position:fixed;inset:0;z-index:2147483001;background:rgb(6 10 16/.5);animation:fd .2s}@keyframes fd{from{opacity:0}}
.sheet{position:fixed;z-index:2147483002;left:0;right:0;bottom:0;max-height:86vh;max-height:86dvh;overflow:auto;overscroll-behavior:contain;background:var(--g-bg);border-radius:28px 28px 0 0;border-top:1px solid color-mix(in srgb,var(--g-ac) 34%,transparent);padding:0 18px calc(22px + env(safe-area-inset-bottom));scrollbar-width:thin}.sheet.new{animation:up .28s cubic-bezier(.22,1,.36,1)}@keyframes up{from{transform:translateY(24px);opacity:0}}
@media(min-width:700px){.sheet{left:auto;right:20px;bottom:20px;width:410px;border-radius:28px;border:1px solid color-mix(in srgb,var(--g-ac) 34%,transparent);max-height:82vh}}
.top{position:sticky;top:0;z-index:2;margin:0 -18px 16px;padding:12px 10px 0 18px;background:var(--g-stars),var(--g-bg)}.hd{display:flex;align-items:center;gap:9px;padding-bottom:8px}.hd>svg{color:var(--g-ac);width:16px;height:16px;flex:none}.hd .ib:first-child{margin-left:-10px}h2{flex:1;min-width:0;font:600 25px/1.2 var(--g-tt);letter-spacing:.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}h3{font:600 19px/1.3 var(--g-tt);margin-bottom:4px}
.top .line{margin:0 0 0 -8px}.tabs{display:flex;padding-right:8px;overflow-x:auto;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}.tabs button{flex:1 0 auto;padding:0 11px;white-space:nowrap;min-height:44px;color:var(--g-dim);position:relative}.tabs [aria-selected=true]{color:var(--g-ink);font-weight:600}.tabs [aria-selected=true]:after{content:"";position:absolute;left:12%;right:12%;bottom:0;height:2px;background:linear-gradient(90deg,transparent,var(--g-ac),transparent)}
.c{border-radius:20px;padding:14px;margin-top:12px;background:color-mix(in srgb,var(--g-soft) 42%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g-line) 80%,transparent)}.c.l{padding:4px 14px}.c .chips{margin:6px -14px 0;padding:2px 14px 6px}
.row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:52px;padding:7px 0;width:100%;text-align:left}.row+.row,.v+.v{background:linear-gradient(90deg,transparent,var(--g-line),transparent) top/100% 1px no-repeat}
.sw{width:44px;height:25px;border-radius:13px;background:var(--g-line);position:relative;flex:none;transition:background .18s}.sw:after{content:"";position:absolute;width:19px;height:19px;border-radius:50%;background:#fff;top:3px;left:3px;box-shadow:0 1px 3px rgb(0 0 0/.3);transition:transform .18s}[aria-checked=true] .sw{background:var(--g-ac)}[aria-checked=true] .sw:after{transform:translateX(19px)}
.dim{color:var(--g-dim);font-size:14.5px}.b{min-height:46px;padding:0 16px;border-radius:999px;font-weight:600;background:color-mix(in srgb,var(--g-soft) 72%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g-ac) 32%,transparent)}.b.p{background:var(--g-ac);color:var(--g-on);box-shadow:0 10px 20px -12px var(--g-ac)}.b.w{width:100%}.t{color:color-mix(in srgb,var(--g-ac) 72%,var(--g-ink));font-weight:600;min-height:42px;padding:0 4px;text-align:left}
.g{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.g .b{flex:1 1 130px}
.v{display:flex;align-items:center;gap:4px;padding:8px 0}.v .i{flex:1;min-width:0;text-align:left;min-height:44px;padding-left:8px}.v b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.md svg,.md .eq{transition:opacity .15s}.md .nm{font:600 20px/1 var(--g-tt)}.md .pl{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;border-radius:50%;background:var(--g-ac);color:var(--g-on);display:grid;place-items:center}.pl svg{width:13px;height:13px}.md .pic{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}.md.pix>svg{position:relative;color:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}.md.pix:after{content:"";position:absolute;inset:0;border-radius:50%;background:rgba(18,24,32,.36)}.md.pix>svg{z-index:1}.ph0{display:grid;justify-items:center;gap:4px;margin:2px 0 14px}.ph0 .md{width:84px;height:84px}.ph0 .nm{font-size:36px}.ph0 .pl{width:30px;height:30px;right:-2px;bottom:-2px}.ph0 .pl svg{width:18px;height:18px}
input,select{width:100%;min-height:48px;border:1px solid var(--g-line);border-radius:16px;background-color:color-mix(in srgb,var(--g-soft) 38%,var(--g-bg));padding:0 14px;font-size:16px}input::placeholder{color:var(--g-dim);opacity:.8}select{appearance:none;-webkit-appearance:none;padding-right:40px;background-image:linear-gradient(45deg,transparent 50%,var(--g-ac) 50%),linear-gradient(-45deg,transparent 50%,var(--g-ac) 50%);background-size:6px 6px;background-position:calc(100% - 22px) 55%,calc(100% - 16px) 55%;background-repeat:no-repeat}option{background:var(--g-bg);color:var(--g-ink)}label{display:block;font-size:14.5px;color:var(--g-dim);margin:14px 0 5px}
.ta{width:100%;font:14px/1.45 ui-monospace,monospace;margin-top:10px;padding:10px 12px;border-radius:16px;border:1px solid var(--g-line);background:transparent;color:inherit}
.seg{display:flex;gap:4px;padding:4px;border-radius:999px;background:color-mix(in srgb,var(--g-soft) 48%,transparent);box-shadow:inset 0 0 0 1px var(--g-line)}.seg button{flex:1;min-height:40px;border-radius:999px;color:var(--g-dim)}.seg.six{display:grid;grid-template-columns:repeat(3,1fr);border-radius:24px}.seg [aria-pressed=true]{background:var(--g-ac);color:var(--g-on);font-weight:600}

.hero{display:flex;align-items:center;gap:14px;width:100%;padding:14px 16px;border-radius:24px;text-align:left;color:var(--g-ink);background:linear-gradient(120deg,color-mix(in srgb,var(--g-ac) 30%,transparent),color-mix(in srgb,var(--g-ac) 9%,transparent));box-shadow:inset 0 1px 1px var(--g-hi),inset 0 0 0 1px color-mix(in srgb,var(--g-ac) 36%,transparent)}.hero:active{transform:scale(.985)}.hero .go{width:50px;height:50px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--g-ac);color:var(--g-on);box-shadow:0 10px 20px -10px var(--g-ac)}.hero .go svg{width:25px;height:25px}.hero b{display:block;font:600 20px/1.25 var(--g-tt)}
.sec{display:flex;align-items:center;justify-content:space-between;margin:22px 2px 8px;min-height:34px}.sec h3{margin:0}.sec .t{display:flex;align-items:center;gap:5px;min-height:44px;margin:-5px 0}.sec .t svg{width:18px;height:18px}
.list{border-radius:22px;padding:2px 14px;background:color-mix(in srgb,var(--g-soft) 42%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g-line) 80%,transparent)}.list+.list{margin-top:12px}.list>*+*{background:linear-gradient(90deg,transparent,var(--g-line),transparent) top/100% 1px no-repeat}
.nv{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:8px 0;text-align:left}.nv .ic{width:34px;height:34px;border-radius:12px;flex:none;display:grid;place-items:center;color:color-mix(in srgb,var(--g-ac) 76%,var(--g-ink));background:color-mix(in srgb,var(--g-ac) 15%,transparent)}.nv .tx{flex:1;min-width:0}.nv .tx b{font-weight:500}.nv .va{color:var(--g-dim);font-size:14.5px;flex:none;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nv>svg{color:var(--g-dim);width:18px;height:18px;flex:none}.nv.op>svg{transform:rotate(90deg)}
.nv .dim,.v .dim{display:block;font-size:13.5px;line-height:1.4}.v .i{min-height:48px;padding-left:12px}.v .i .dim{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.v .i .dim.d{white-space:normal}.v>svg{color:var(--g-dim);width:18px;height:18px;flex:none}.v .nm.no{color:var(--g-dim)}
.list .v.on{padding-bottom:4px}.act{display:flex;gap:4px;padding:0 0 8px 50px}.act button{min-height:40px;padding:0 12px;border-radius:999px;display:flex;align-items:center;gap:6px;font-size:14px;color:var(--g-ink)}.act svg{width:17px;height:17px;color:var(--g-ac)}.list>.act{background:none}
.add{display:flex;gap:8px;margin-top:10px}.add button{flex:1;min-width:0;min-height:66px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:14px;font-weight:500;background:color-mix(in srgb,var(--g-soft) 60%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g-ac) 26%,transparent)}.add svg{color:var(--g-ac)}.add .p{background:var(--g-ac);color:var(--g-on);box-shadow:0 10px 20px -12px var(--g-ac)}.add .p svg{color:inherit}
.seg.one button{min-width:0;padding:0;font-size:14.5px}.seg.sm{flex:none;padding:3px}.seg.sm button{min-height:38px;padding:0 13px;font-size:14.5px}.fil{display:flex;align-items:center;gap:8px;margin:10px -18px 0 0}.fil .chips{margin:0;padding:2px 18px 2px 0;flex:1;min-width:0}.srch{position:relative}.srch svg{position:absolute;left:15px;top:14px;color:var(--g-dim);pointer-events:none}.srch input{padding-left:43px;border-radius:999px}
.note{font-size:14px;color:var(--g-dim);margin:14px 4px 0;line-height:1.5}.bad{color:var(--g-bad)}.empty{padding:16px 4px 14px;text-align:center}.empty .b{margin-top:12px}.hd+.line+.tabs{margin-left:-8px}
.top.sub{background:var(--g-bg)}.add .p.p{background:color-mix(in srgb,var(--g-ac) 26%,transparent);color:var(--g-ink);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g-ac) 55%,transparent)}.add .p.p svg{color:var(--g-ac)}
.chips.wr{margin:8px 0 0;padding:0;flex-wrap:wrap}.hb{color:var(--g-dim)}.hb.yes{color:var(--g-ac)}.chips{display:flex;gap:6px;overflow-x:auto;margin:10px -18px 0;padding:2px 18px 6px;scrollbar-width:none}.chips button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;font-size:14.5px;color:var(--g-dim);box-shadow:inset 0 0 0 1px var(--g-line)}.chips [aria-pressed=true]{background:var(--g-ac);color:var(--g-on);box-shadow:none}
.big{font:600 30px/1.2 var(--g-tt)}.dayr{display:grid;grid-template-columns:46px 1fr 62px 52px;gap:8px;align-items:center;min-height:32px;font-size:14.5px;font-variant-numeric:tabular-nums}.list .dayr{background:none}.tr{height:8px;border-radius:4px;background:color-mix(in srgb,var(--g-line) 60%,transparent)}.tr i{display:block;height:100%;border-radius:4px;background:var(--g-ac)}.dayr span:nth-child(3){text-align:right}.fl{color:var(--g-bad);font-size:13px}
.via{display:flex;align-items:center;gap:10px;font-size:13.5px;line-height:1.35;color:var(--g-dim);padding:0 14px 8px}.via span{flex:1}.via button{flex:none;min-height:36px;padding:0 12px;border-radius:999px;font-weight:600;background:var(--g-ac);color:var(--g-on)}
.v.on b{color:var(--g-ac)}.v .d{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.b.s{min-height:40px;padding:0 14px;font-size:14.5px;flex:none}.b:disabled{opacity:.55}.ck{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--g-dim);flex:none;margin:0 4px}.on .ck{border:7px solid var(--g-ac)}
.err{color:var(--g-bad);font-size:14.5px;margin-top:8px}.foot{position:sticky;bottom:calc(-22px - env(safe-area-inset-bottom));margin:14px -18px calc(-22px - env(safe-area-inset-bottom));padding:12px 18px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--g-bg) 18%)}
.toast{position:fixed;z-index:2147483003;left:0;right:0;margin:auto;top:var(--g-top,64px);width:max-content;max-width:min(92vw,420px);background:var(--g-bg);color:var(--g-ink);border:1px solid color-mix(in srgb,var(--g-ac) 46%,transparent);border-radius:20px;padding:10px 16px;font-size:15px;display:flex;gap:12px;align-items:center;box-shadow:0 18px 36px -16px rgb(var(--g-sh)/.75);animation:dn .24s}.q .toast{top:calc(var(--g-top,64px) + var(--g-ct,60px) + 8px)}.toast button{font-weight:700;min-height:40px;white-space:nowrap;color:var(--g-ac)}
@media(max-width:350px){.cr .ib{width:34px}.pc{padding-left:6px;padding-right:6px}.pc button{width:50px}.sheet{padding-left:14px;padding-right:14px}.top{margin-left:-14px;margin-right:-14px}.act button{white-space:nowrap;padding:0 8px}.fil{margin-right:-14px}.nv{gap:10px}.add button{font-size:13px}}
[hidden]{display:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  const host = h('div', { id: HOST_ID }), sh = host.attachShadow({ mode: 'open' }), st = D.createElement('style'); st.textContent = CSSTXT;
  const root = h('div', { class: 'r' });
  const orb = h('button', { class: 'orb glass' }), card = h('div', { class: 'card', role: 'group', 'aria-label': 'Đang đọc thoại', hidden: true });
  const layer = h('div'), toastBox = h('div', { 'aria-live': 'polite' });
  root.append(card, orb, layer, toastBox); sh.append(st, root); (D.body || D.documentElement).append(host);
  for (const ev of ['keydown', 'keyup', 'keypress', 'paste']) host.addEventListener(ev, e => { if (e.key === 'Escape' && open) closeSheet(); e.stopPropagation(); });

  let state = 'idle', wide = false, hearBtn = null, cardKey = '';
  const busy = () => state === 'load' || state === 'play';
  function ringOf(p) { const s = D.createElementNS(NS, 'svg'), c = D.createElementNS(NS, 'circle'); s.setAttribute('viewBox', '0 0 46 46'); s.setAttribute('class', 'ring'); for (const [k, v] of Object.entries({ cx: 23, cy: 23, r: 21.8, pathLength: 100, 'stroke-dasharray': p + ' 100' })) c.setAttribute(k, v); s.append(c); return s; }
  let loadAt = 0;
  function setState(s) {
    if (s !== 'load') loadAt = 0; else if (!loadAt) loadAt = Date.now();
    state = s; lamp(); orb.className = 'orb glass ' + s;
    orb.replaceChildren(...[s === 'load' ? ringOf(28) : Q ? ringOf(Math.round((Q.i + (s === 'done' ? 1 : .5)) / Q.ls.length * 100)) : null, s === 'play' ? bars() : icon(s === 'paused' ? 'play' : s === 'load' ? 'wait' : 'say')].filter(Boolean));
    orb.setAttribute('aria-label', busy() ? 'Tạm dừng đọc' : s === 'paused' ? 'Nghe tiếp' : 'Nghe từ đoạn đang xem. Giữ để mở cài đặt');
    if (hearBtn) { const p = hearBtn.querySelector('.pl'); if (p) p.replaceChildren(icon(busy() && !Q ? (state === 'load' ? 'wait' : 'pause') : 'play')); if (!busy()) hearBtn = null; }
    drawCard();
  }
  const langTag = l => LANGS[langOf(l, voiceOf(l))];
  const waitSay = () => { const s = Math.ceil((Q.due - Date.now()) / 1000); const was = Math.max(1, Math.round((Date.now() - loadAt) / 1000)), more = extraAt > loadAt ? ', đang gửi thêm lượt nữa' : ''; return !Q.due ? `Đang tạo giọng, đã đợi ${was} giây${more}` : s > 0 ? `Đang chuẩn bị ${Q.whole ? 'cả lượt' : 'giọng'}, còn khoảng ${s} giây` : `Fish chậm hơn mọi khi, đã đợi ${was} giây${more}`; };
  const waiting = () => !!(Q && state === 'load' && (Q.due || Date.now() - loadAt > 1000)), waitLine = () => (waiting() ? h('div', { class: 'via wait' }, h('span', { role: 'status' }, waitSay())) : null);
  setInterval(() => { if (!waiting() || card.hidden) return; let e = card.querySelector('.wait span'); if (!e) { drawCard(); e = card.querySelector('.wait span'); } const x = waitSay(); if (e && e.textContent !== x) e.textContent = x; }, 500);
  const viaLine = v => Q.via && v?.id ? h('div', { class: 'via' }, h('span', {}, 'Giọng của máy, vì ' + (/^(?:Fish|VieNeu|Cartesia|ElevenLabs|Inworld|MiMo)/.test(Q.via) ? Q.via : Q.via[0].toLowerCase() + Q.via.slice(1)) + '.'), isXS(v.id) ? h('button', { onclick: () => { view = v.id.slice(0, 2); openSheet(true); } }, xOf(v.id).key ? 'Xem lượt' : 'Nối ' + xOf(v.id).name) : isCT(v.id) ? h('button', { onclick: () => { view = 'ct'; openSheet(true); } }, ckey ? 'Xem lượt' : 'Nối Cartesia') : isVN(v.id) ? h('button', { onclick: () => { view = 'vn'; openSheet(true); } }, 'Xem lượt') : (!key || /khóa Fish|số dư/i.test(Q.via)) && h('button', { onclick: () => { view = 'fish'; openSheet(true); } }, key ? 'Sửa khóa' : 'Nối Fish')) : null;
  // Thu gọn: chỉ nghe, dừng, câu sau. Chạm vào chữ thì mở to: cả câu, bản dịch, tua, diễn lại
  function drawCard() {
    root.classList.toggle('q', !!Q && !open); orb.hidden = !!Q && !open && wide; card.hidden = !Q || open; if (card.hidden) { cardKey = ''; return; }
    const { ls, i } = Q, l = ls[i], n = ls.length, v = voiceOf(l), k = [state, i, wide, l.text, v?.names[0], Q.via, n, l.call, waiting(), !!Q.whole].join('|'); if (k === cardKey) return; const fresh = !cardKey; if (fresh) placeTop(); cardKey = k;
    const pic = v && !wide ? picOf(v.names) : '', lit = busy(), who = l.tale ? 'Lời kể' : v ? v.names[0] : 'Giọng của máy', act = () => state === 'done' ? goTo(Q.i) : toggle(), say = state === 'load' ? 'Đang tạo giọng, chạm để dừng' : lit ? 'Tạm dừng' : state === 'done' ? 'Nghe lại câu này' : 'Nghe tiếp', pct = `width:${Math.round((i + (state === 'done' ? 1 : .5)) / n * 100)}%`;
    const flip = () => { wide = !wide; drawCard(); card.querySelector(wide ? '.pn .ib' : '.ct')?.focus({ preventScroll: true }); }, x = h('button', { class: 'ib', 'aria-label': 'Đóng trình đọc', onclick: stop }, icon('x'));
    card.className = 'card' + (fresh ? ' new' : '');
    if (!wide) card.replaceChildren(...[h('div', { class: 'cr' },
      h('button', { class: 'md glass' + (pic ? ' pix' : ''), 'aria-label': say, onclick: act }, pic && h('img', { class: 'pic', src: pic, alt: '' }), icon(state === 'load' ? 'wait' : lit ? 'pause' : 'play')),
      h('button', { class: 'ct', 'aria-expanded': 'false', 'aria-label': 'Mở to. ' + l.text, onclick: flip }, h('b', {}, h('em', {}, who), h('small', {}, `${l.call ? 'gọi điện ' : ''}${i + 1}/${n}`)), h('span', {}, l.text)),
      h('button', { class: 'ib', 'aria-label': 'Câu sau', disabled: i >= n - 1, onclick: () => goTo(Q.i + 1) }, icon('next')), x), waitLine() || viaLine(v), h('div', { class: 'hair' }, h('i', { style: pct }))].filter(Boolean));
    else card.replaceChildren(...[h('div', { class: 'pn' }, h('div', {}, h('b', {}, who), h('small', {}, `Tiếng ${langTag(l)}, câu ${i + 1}/${n}`)),
        h('button', { class: 'ib', 'aria-label': 'Thu gọn', onclick: flip }, icon('up')), h('button', { class: 'ib', 'aria-label': 'Cài đặt', onclick: () => openSheet() }, icon('gear')), x),
      h('div', { class: 'px' }, h('p', { lang: TAG[langOf(l, v)] }, l.text), l.tr && !rxAny.test(l.tr) && h('p', {}, tidy(l.tr))), waitLine() || viaLine(v),
      n > 1 && n <= 20 ? h('div', { class: 'dots' }, ...ls.map((_, q) => h('button', { class: q === i ? 'now' : q < i ? 'was' : '', 'aria-label': 'Tới câu ' + (q + 1), onclick: () => goTo(q) }))) : h('div', { class: 'hair in' }, h('i', { style: pct })),
      h('div', { class: 'pc' },
        h('button', { onclick: retake }, icon('redo'), h('small', {}, useFish(v) ? 'Diễn lại' : 'Đọc lại')),
        h('button', { class: 'skip', 'aria-label': 'Câu trước', disabled: !i, onclick: () => goTo(Q.i - 1) }, icon('prev')),
        h('button', { class: 'go', 'aria-label': say, onclick: act }, icon(state === 'load' ? 'wait' : lit ? 'pause' : 'play')),
        h('button', { class: 'skip', 'aria-label': 'Câu sau', disabled: i >= n - 1, onclick: () => goTo(Q.i + 1) }, icon('next')),
        h('button', { onclick: () => { const e = l.node.parentElement; if (e?.isConnected) { wide = false; drawCard(); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else toast('Câu này không còn trên màn hình.'); } }, icon('find'), h('small', {}, 'Tới câu')))].filter(Boolean));
    root.style.setProperty('--g-ct', (card.offsetHeight || 60) + 'px'); yieldFab();
  }
  function hideFab() { const f = D.getElementById('ggmsg-host')?.shadowRoot?.querySelector('.fab'), z = open ? 'hidden' : ''; if (f && f.style.visibility !== z) f.style.visibility = z; }
  function yieldFab() {
    hideFab();
    if (card.hidden) return; const f = D.getElementById('ggmsg-host')?.shadowRoot?.querySelector('.fab'), a = f && !f.hidden ? f.getBoundingClientRect() : null; card.style.left = card.style.right = ''; if (!a?.width) return;
    const c = card.getBoundingClientRect(); if (a.top >= c.bottom || a.bottom <= c.top || a.left >= c.right || a.right <= c.left) return;
    if (a.left + a.width / 2 > innerWidth / 2) card.style.right = Math.round(innerWidth - a.left + 6) + 'px'; else card.style.left = Math.round(a.right + 6) + 'px';
  }
  const lmOn = () => D.documentElement.hasAttribute('data-lmp-theme');
  function theme() {
    const de = D.documentElement, lm = lmOn(), c = getComputedStyle(D.body).backgroundColor.match(/[\d.]+/g)?.map(Number) || [];
    const dark = lm ? de.getAttribute('data-lmp-mode') === 'dark' : c.length >= 3 && c[3] !== 0 ? (c[0] * .3 + c[1] * .59 + c[2] * .11) < 128 : D.body.classList.contains('dark-theme') || matchMedia('(prefers-color-scheme:dark)').matches;
    root.classList.toggle('dark', dark); root.classList.toggle('lm', lm && !!getComputedStyle(de).getPropertyValue('--bg-card').trim());
    hlPaint((lm && getComputedStyle(de).getPropertyValue('--sky-deep').trim()) || (dark ? '#8fa9c8' : '#4d6c90'));
  }
  // Theme đổi sáng tối hoặc đổi preset thì đổi theo ngay
  let themeT = 0; new MutationObserver(() => { clearTimeout(themeT); themeT = setTimeout(theme, 120); }).observe(D.documentElement, { attributes: true, attributeFilter: ['data-lmp-theme', 'data-lmp-mode', 'style'] });
  function placeTop() { const r = D.querySelector('[data-lmp-hdr],ms-toolbar,.page-header')?.getBoundingClientRect(); root.style.setProperty('--g-top', (r && r.height && r.bottom > 20 && r.bottom < innerHeight * .4 ? Math.round(r.bottom) + 8 : 64) + 'px'); }
  function place() { const y = Math.max(60, Math.min(innerHeight - 110, cfg.y * innerHeight)); orb.style.top = y + 'px'; orb.style.left = cfg.side === 'left' ? '8px' : 'auto'; orb.style.right = cfg.side === 'left' ? 'auto' : '8px'; placeTop(); }
  function dodge() {
    if (cfg.moved || open || drag) return; const y0 = cfg.y;
    const hit = () => { const p = orb.getBoundingClientRect(); for (const y of [p.top - 6, p.top + p.height / 2, p.bottom + 6]) for (const x of [p.left + 4, p.left + p.width / 2]) for (const e of D.elementsFromPoint(x, y)) { if (e === host || e === D.body) continue; for (let q = e; q && q !== D.body; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') { const z = q.getBoundingClientRect(); if (z.width < 120 && z.height < 160) return true; break; } } return false; };
    for (let i = 0; i < 9 && hit(); i++) { cfg.y += .06; if (cfg.y > .68) cfg.y = .12; place(); }
    if (hit()) { cfg.y = y0; place(); }
  }
  // Nút tròn: chạm để nghe hoặc tạm dừng, giữ để mở cài đặt, kéo để dời chỗ
  let drag = null, dragged = false, holdT = 0;
  const unhold = () => { clearTimeout(holdT); orb.classList.remove('hold'); };
  orb.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, r: orb.getBoundingClientRect(), id: e.pointerId }; dragged = false; orb.classList.add('hold'); clearTimeout(holdT); holdT = setTimeout(() => { if (!drag || dragged) return; drag = null; dragged = true; unhold(); try { navigator.vibrate?.(12); } catch {} openSheet(); }, 480); });
  W.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!dragged && Math.hypot(dx, dy) < 8) return; dragged = true; unhold(); orb.style.right = 'auto'; orb.style.left = drag.r.left + dx + 'px'; orb.style.top = drag.r.top + dy + 'px'; });
  const drop = e => { unhold(); if (!drag || e.pointerId !== drag.id) { setTimeout(() => { dragged = false; }, 50); return; } drag = null; if (!dragged) return; const r = orb.getBoundingClientRect(); cfg.side = r.left + r.width / 2 < innerWidth / 2 ? 'left' : 'right'; cfg.y = r.top / innerHeight; cfg.moved = true; saveCfg(); place(); setTimeout(() => { dragged = false; }, 50); };
  W.addEventListener('pointerup', drop); W.addEventListener('pointercancel', drop); W.addEventListener('resize', place);
  orb.addEventListener('contextmenu', e => e.preventDefault());
  orb.addEventListener('click', () => { if (dragged) return; if (!cfg.tip) { cfg.tip = true; saveCfg(); if (!voices().length) return openSheet(); } toggle(); });

  let tt = 0;
  function toast(m, toKey, toVoice, toSet) {
    clearTimeout(tt); const b = toKey ? h('button', { onclick: () => { toastBox.replaceChildren(); view = 'fish'; openSheet(true); } }, key ? 'Sửa khóa' : 'Nối Fish') : toVoice ? h('button', { onclick: () => { toastBox.replaceChildren(); view = 'phone'; openSheet(true); } }, 'Cách cài') : toSet ? h('button', { onclick: () => openSheet() }, 'Cài đặt') : null;
    root.style.setProperty('--g-ct', (card.offsetHeight || 60) + 'px');
    toastBox.replaceChildren(h('div', { class: 'toast' }, h('span', {}, m), b)); tt = setTimeout(() => toastBox.replaceChildren(), b ? 9000 : 4500);
  }

  let picked = null, lib = null; const asked = new Set();
  const startDraft = i => { const v = voices()[i]; draft = v ? { i, names: v.names.join(' / '), lang: v.lang, id: v.id, alts: altsOf(v).map(a => ({ ...a })), gone: v.gone || [], style: v.base ?? v.style ?? '', note: v.note || '' } : { i: -1, names: '', lang: voices()[0]?.lang || 'zh', id: '', alts: [], gone: [], style: '', note: '' }; draft.g = draft.alts.find(a => a.id === draft.id)?.g || draft.alts.find(a => a.g)?.g || cfg.g || 'm'; formErr = ''; view = 'edit'; learnGen(); };
  const addAlt = a => { if (isKho(a.id)) setTimeout(() => khoKeep(a.id), 0); const x = draft.alts.find(y => y.id === a.id); if (x) { if (a.name) x.name = a.name; if (a.g) x.g = a.g; } else { draft.alts.push({ id: a.id, name: a.name, ...(a.g ? { g: a.g } : {}) }); if (draft.alts.length > 12) draft.alts.shift(); } draft.gone = draft.gone.filter(g => g !== a.id); draft.id = a.id; if (a.g) draft.g = a.g; else learnGen(); touch(true); };
  // Giọng dán link chưa biết nam hay nữ: hỏi Fish một lần
  async function learnGen() { const d = draft; if (!key || !d) return; let ch = 0; for (const a of d.alts.filter(x => !x.g && !isExt(x.id) && !asked.has(x.id)).slice(0, 8)) { asked.add(a.id); try { const x = await get('https://api.fish.audio/model/' + a.id, { Authorization: 'Bearer ' + key }, 'json'), g = genOf(x.tags); if (!a.name) a.name = cleanName(x.title); if (g) a.g = g; if (g && d.id === a.id) d.g = g; ch++; } catch {} } if (ch && draft === d) touch(true); if (ch && draft === d && view === 'edit' && !/^(?:INPUT|SELECT)$/.test(sh.activeElement?.tagName || '')) renderSheet(); }
  const favBtn = (a, lang, after) => h('button', { class: 'ib hb' + (isFav(a.id) ? ' yes' : ''), 'aria-pressed': String(isFav(a.id)), 'aria-label': 'Yêu thích ' + (a.name || 'giọng này'), onclick: () => { flipFav(a, lang); after(); } }, icon(isFav(a.id) ? 'heartOn' : 'heart'));
  const setGen = g => { draft.g = cfg.g = g; saveCfg(); };
  const sayPersona = p => p ? [...p.t.map(k => TYPE[k][0].toLowerCase()), ...p.tex.map(x => ({ 'low, deep voice': 'giọng trầm', 'hoarse, husky voice': 'giọng khàn', 'clear, bright voice': 'giọng trong', 'soft, light voice': 'giọng mềm', 'speaking slowly': 'nói chậm', 'speaking fast': 'nói nhanh' })[x])].join('; ') : '';
  const draftPersona = () => { const p = personaOf({ names: draft.names.split('/').map(tidy).filter(Boolean), base: draft.style, style: draft.style }); return draft.style ? '' : p ? 'Tool đọc từ prompt: ' + sayPersona(p) + '.' : pers[cid] ? 'Prompt không nói rõ tính cách người này. Bạn có thể tự chọn.' : 'Mở mục System instructions một lần để tool đọc tính cách.'; };
  const styleNow = () => cleanStyle([...new Set([draft.style, describe(draft.note)].filter(Boolean).join(', ').split(', '))].filter(Boolean).join(', '));
  const noteHint = () => { const d = describe(draft.note); return !draft.note.trim() ? 'Dùng khi lời dẫn không nói rõ cảm xúc.' : d ? 'Tool hiểu là: ' + d : 'Tool chưa hiểu chữ này, thử từ khác.'; };
  // Lưu ngay khi đã chọn giọng, không đợi bấm nút
  function commit() {
    const d = draft; if (!d) return null; let ns = d.names.split('/').map(x => tidy(x).replace(/[|\[\]]/g, '')).filter(Boolean).slice(0, 5);
    if (d.i < 0 && !d.alts.length && !ns.length) return null;
    if (!ns.length) { const free = (pers[cid]?.names || []).filter(q => !voices().some(v => v.names.some(a => q.some(b => norm(a) === norm(b))))); ns = free.length === 1 && !voices().length ? free[0].slice() : [ALL]; d.names = ns.join(' / '); }
    const v = { names: ns, lang: d.lang, id: d.id, alts: d.alts.map(a => ({ ...a })), gone: d.gone.slice(-20), style: styleNow(), base: d.style, note: tidy(d.note), src: 'me' }, x = voices().slice();
    // Ảnh đi theo nhân vật, kể cả khi đổi tên
    if (d.pic !== undefined) setPic(ns, d.pic); else if (x[d.i] && !ns.some(n => x[d.i].names.includes(n))) { const p = x[d.i].names.map(n => pics[picKey(n)]).find(Boolean); if (p) setPic(ns, p); }
    if (d.i >= 0 && x[d.i]) x[d.i] = v; else x.push(v); setVoices(x); if (dels[cid]) setDel(ns, false); d.i = voices().findIndex(o => o.names.some(a => norm(a) === norm(ns[0]))); d.dirty = false; d.saw = 1; return v;
  }
  let typeT = 0; const touch = now => { if (!draft) return; draft.dirty = true; clearTimeout(typeT); if (now) return commit(); const d = draft; if (d.names.trim() && (d.alts.length || d.i >= 0)) typeT = setTimeout(() => { if (draft === d && d.dirty && d.names.trim()) commit(); }, 700); };
  const flush = () => (draft && draft.dirty ? commit() : null);
  const needKey = v => v && v.id && !isVN(v.id) && !keyFor(v.id), srcOf = id => isXS(id) ? xOf(id).name : isCT(id) ? 'Cartesia' : isVN(id) ? 'VieNeu' : 'Fish', canHear = id => (isXS(id) ? !!xOf(id).key : isExt(id) || !!key);
  const saidSaved = v => { if (v) toast(needKey(v) ? `Đã lưu giọng cho ${v.names[0]}. Nối ${srcOf(v.id)} thì mới nghe được giọng này.` : `Đã lưu giọng cho ${v.names[0]}.`, needKey(v)); };
  const openFish = u => { if (draft && (view === 'edit' || view === 'lib')) { flush(); save('pend', { cid, draft, t: Date.now() }); } W.open(u, '_blank', 'noopener'); };
  let open = false, view = 'home', draft = null, keyErr = '', keyBusy = false, keyInput = false, formErr = '';
  function openSheet(keep) { theme(); card.className = 'card'; if (!draft) sync(); toastBox.replaceChildren(); open = true; if (!keep) view = 'home'; keyErr = ''; scanTags(); renderSheet(); drawCard(); layer.querySelector('.hd button')?.focus({ preventScroll: true }); }
  function closeSheet() { setTimeout(hideFab, 0); const v = view === 'edit' || view === 'lib' ? flush() || (draft?.i >= 0 && draft.saw !== undefined && voices()[draft.i]) : null; if (view === 'edit' || view === 'lib') { draft = null; view = 'home'; } open = false; layer.replaceChildren(); if (!Q && busy()) stop(); drawCard(); if (v) saidSaved(v); }
  const UP = { lib: 'edit', use: 'fish' };
  function goBack() { if (view === 'edit') { const v = flush() || (draft?.saw !== undefined && draft.i >= 0 && voices()[draft.i]); draft = null; view = 'home'; renderSheet(); if (v) saidSaved(v); return; } if (view === 'lib') stop(); if (view === 'lib' && lib?.make) { lib.make = null; renderSheet(); return search(); } view = UP[view] || 'home'; renderSheet(); }
  const go = v => { view = v; renderSheet(); };
  const head = (t, back, tabs) => h('div', { class: 'top' + (back ? ' sub' : '') }, h('div', { class: 'hd' }, back ? h('button', { class: 'ib', 'aria-label': 'Quay lại', onclick: goBack }, icon('back')) : icon('star'), h('h2', {}, t), h('button', { class: 'ib', 'aria-label': 'Đóng', onclick: closeSheet }, icon('x'))), h('div', { class: 'line' }), tabs);
  const sec = (t, ic, label, f) => h('div', { class: 'sec' }, h('h3', {}, t), f && h('button', { class: 't', onclick: f }, icon(ic), label));
  const list = (...x) => h('div', { class: 'list' }, ...x);
  const nav = (ic, t, d, va, f) => h('button', { class: 'nv', onclick: f }, h('span', { class: 'ic' }, icon(ic)), h('span', { class: 'tx' }, h('b', {}, t), d && h('span', { class: 'dim' }, d)), va && h('span', { class: 'va' }, va), icon('go'));
  // Nút nghe thử hình tròn: chữ đầu của tên, bấm lần nữa để dừng
  const face = (name, pic, no) => pic ? h('img', { class: 'pic', src: pic, alt: '' }) : h('span', { class: 'nm' + (no ? ' no' : '') }, [...(name || '✦').trim()][0]?.toUpperCase() || '✦');
  const hear = (name, label, f, pic) => h('button', { class: 'md glass', 'aria-label': label, onclick: e => { const b = e.currentTarget; if (hearBtn === b && busy()) return stop(); f(); if (busy()) { hearBtn = b; setState(state); } } }, face(name, pic), h('span', { class: 'pl' }, icon('play')));
  const sw = (ic, t, d, on, f) => h('button', { class: 'nv', role: 'switch', 'aria-checked': String(on), onclick: () => { f(); saveCfg(); renderSheet(); } }, h('span', { class: 'ic' }, icon(ic)), h('span', { class: 'tx' }, h('b', {}, t), d && h('span', { class: 'dim' }, d)), h('span', { class: 'sw' }));
  function renderSheet() {
    setTimeout(hideFab, 0);
    if (!open) return; const old = layer.querySelector('.sheet'), vk = view, y = old?.dataset.v === vk ? old.scrollTop : 0; hearBtn = null;
    const s = h('div', { class: 'sheet' + (old ? '' : ' new'), role: 'dialog', 'aria-label': 'Đọc Thoại', 'data-v': vk }, ...(view === 'edit' ? editView() : view === 'lib' ? libView() : view === 'pick' ? pickView() : view === 'phone' ? phoneView() : view === 'use' ? useView() : view === 'act' ? actView() : view === 'tel' ? telView() : view === 'tale' ? taleView() : view === 'dl' ? dlView() : view === 'ct' ? ctView() : XS[view] ? xView(XS[view]) : view === 'vn' ? vnView() : view === 'fish' ? fishView() : view === 'dir' ? dirView() : homeView()));
    layer.replaceChildren(h('div', { class: 'back', onclick: closeSheet }), s); s.scrollTop = y;
  }
  const DIRECTOR = `# DIỄN GIỌNG (áp dụng cho câu thoại tiếng Trung, Nhật, Hàn, Anh, Nga, Pháp, Đức, Việt)
Trước mỗi câu thoại, xác định cảm xúc bề mặt, cảm xúc thật bên dưới và chỗ tâm lý đổi chiều. Rồi ghi chỉ dẫn trong [...] bằng tiếng Việt, đặt BÊN TRONG dấu ngoặc của câu thoại, ngay trước chữ chịu ảnh hưởng.
- THẺ TÊN ẨN (bắt buộc): MỌI cặp "..." có lời nói đều mở đầu bằng [@tên người nói], đứng trước mọi chỉ dẫn khác. Tool đọc thẻ để chọn đúng giọng rồi ẩn đi, người đọc không thấy.
  + Nhân vật có tên: ghi đúng một tên như trong hồ sơ suốt truyện: [@Lý Hàn]. Không đổi sang biệt danh hay "anh", "cô".
  + Người không có tên: ghi vị trí hoặc danh xưng, thêm nam/nữ, và giữ nguyên cách ghi đó về sau: [@Quản gia, nam] [@Mẹ của Lý Hàn, nữ] [@Phục vụ, nữ].
  + Thẻ chỉ nằm trong "...", không tính vào số chỉ dẫn, không ghi ở lời dẫn hay bản dịch. Một lượt nhiều người nói thì mỗi câu một thẻ, kể cả khi cùng người nói tiếp. Lời dẫn vẫn viết tự nhiên như thường, không nhắc tới thẻ.
{{TEN}}- Sau thẻ tên: một chỉ dẫn hơi thở hoặc cảm xúc. Giữa câu: chỉ thêm khi cảm xúc thật sự đổi. Tối đa 3 chỉ dẫn mỗi câu, câu ngắn chỉ 1.
- Câu bình thường thì chỉ ghi thẻ tên. Không ghép hai cảm xúc chọi nhau trong cùng một ngoặc.
- Nhịp: [ngắt nhẹ 0.3s] [dừng 1.5s] [nói nhanh, dồn dập] [chậm rãi, nhấn từng chữ] [nhỏ dần, buông lơi cuối câu]
- Hơi thở: [thở dài mệt mỏi] [thở hắt ra bằng mũi] [hít vào một hơi sâu] [hít gấp, giật mình] [nuốt nước bọt] [hắng giọng] [hụt hơi, nói đứt quãng]
- Ngượng: [cười gượng] [ngập ngừng, lắp bắp] [khựng lại, sượng trân] [nói lí nhí]
- Giận, lạnh: [gằn giọng, hạ thấp tông] [kìm nén, giọng căng cứng] [quát, giận dữ] [cười khẩy, mỉa mai] [giọng phẳng lỳ, vô cảm]
- Buồn: [run giọng, kìm nước mắt] [nghẹn ngào, tắc tiếng] [giọng rỗng, khàn đặc] [cười chua chát] [thì thầm mong manh]
- Vui, thân: [vừa cười vừa nói] [ấm áp, gần gũi] [tinh nghịch, trêu chọc] [phấn khích, vút cao giọng]
- Sợ, nghi: [thì thầm dồn dập, thở gấp] [run rẩy, lạc tông] [nghi hoặc, dò xét]
- Cảnh khóc, níu kéo: chẻ thoại thành từng mẩu 2 đến 5 chữ, mỗi mẩu một cặp ngoặc kép, kết bằng "……".
- Lời thoại viết như người thật nói: dùng … khi chần chừ, —— khi tự ngắt lời, thỉnh thoảng có từ đệm đúng thứ tiếng đó (嗯、那个 / えっと、あの / 음, 저기 / um, I mean / ну, э-э / euh, enfin / äh, also / ờm, thì, này).
- Mọi câu thoại đều đặt trong dấu ngoặc kép "...", bản dịch tiếng Việt để ngoài, trong (...).
- Nhân vật nói tiếng Việt thì ghi [...] ngay trong câu thoại tiếng Việt và không kèm bản dịch: "[@Minh] [thở hắt ra bằng mũi] Ừ, đi đi. [nhỏ dần, buông lơi cuối câu] …Nhớ mặc ấm."
- Không ghi [...] trong lời dẫn và bản dịch tiếng Việt.
Ví dụ: "[@Lý Hàn] [hít vào một hơi sâu] 我没事…… [run giọng, kìm nước mắt] 你走吧。"`;
  const shortRules = () => { const l = voices().filter(v => v.names[0] !== ALL).map(v => `[@${v.names[0]}]`); return DIRECTOR.replace('{{TEN}}', l.length ? `  + Thẻ của các nhân vật đã có giọng: ${l.join(' ')}\n` : ''); };
  const copyBtn = (label, text, cls) => h('button', { class: cls, onclick: async e => { const b = e.currentTarget, t = text(); try { await navigator.clipboard.writeText(t); b.textContent = 'Đã chép'; } catch { b.parentNode.after(h('textarea', { rows: 8, readonly: true, class: 'ta' }, t)); } } }, label);
  const deepRules = () => { const p = voices().map(v => `- ${v.names[0]}: tiếng ${LANGS[v.lang]}${[STYLES[v.base ?? v.style] && (v.base ?? v.style) ? STYLES[v.base ?? v.style].toLowerCase() : '', v.note].filter(Boolean).map(x => ', ' + x).join('')}.`).join('\n'); return DEEP.replace('{{GIONG}}', p ? 'Giọng đã định sẵn:\n' + p + '\n' : ''); };
  const DEEP = `# ĐẠO DIỄN GIỌNG NÓI
Áp dụng cho mọi câu thoại tiếng Trung, Nhật, Hàn, Anh, Nga, Pháp, Đức, Việt. Câu thoại đặt trong dấu ngoặc kép "...".
- Nhân vật NƯỚC NGOÀI: câu thoại trong "..." viết bằng tiếng mẹ đẻ của nhân vật; bản dịch tiếng Việt đặt ở dòng ngay dưới, trong ngoặc đơn (...). Nếu đầu vào chỉ có thoại tiếng Việt, tự chuyển thành thoại tiếng mẹ đẻ đúng tính cách rồi đặt bản tiếng Việt trong (...).
- Nhân vật NGƯỜI VIỆT (hoặc cảnh thuần Việt): giữ NGUYÊN 100% tiếng Việt trong "...", KHÔNG chuyển sang ngoại ngữ, KHÔNG thêm bản dịch (...) bên dưới. Ghi chỉ dẫn giọng thẳng bên trong "..." và viết chuẩn văn nói tiếng Việt để máy đọc trực tiếp thành tiếng luôn.
- Ngoại lệ: nhân vật nước ngoài đang cố nói tiếng Việt trong bối cảnh truyện -> giữ tiếng Việt trong "...", không cần (...), có thể thêm nhịp ngập ngừng nhẹ đúng ngữ cảnh.
- Mục tiêu tối thượng: câu thoại sẽ được máy đọc thành tiếng, nên viết để NGHE chứ không phải để đọc bằng mắt. Người nghe phải có cảm giác đang nghe lén một người thật ngoài đời, không phải diễn viên đọc kịch bản.

## 1. Nghĩ thầm trước mỗi câu thoại (không viết ra)
1. Nhân vật MUỐN gì từ người đối diện ngay lúc này, và đang GIẤU điều gì? Giọng sẽ vô tình để lộ ở đúng chữ nào?
2. Cơ thể đang ở trạng thái nào: mệt rã rời, lạnh run, hơi say, ngái ngủ, vừa chạy, vừa khóc, đau họng, đang kìm nước mắt? Cơ thể quyết định nhịp thở và độ dày giọng.
3. Khoảng cách vật lý: sát tai, ngồi cạnh trong phòng kín, đối diện quán ăn, qua điện thoại, hay gọi vọng từ xa? Càng gần càng nhỏ, chậm và nhiều hơi.
4. Câu này có chạm vào vết thương tâm lý (trigger) không? Nếu có, giọng phải đổi nhịp: khựng lại, nhanh vụt lên để lảng tránh, hoặc đột ngột phẳng xuống để phòng thủ.
5. Người nghe là ai với họ: người yêu, kẻ thù, cấp trên, bạn thân, người cũ, hay đang tự nói với chính mình?
6. Đuôi câu này nên RƠI XUỐNG (chốt, lạnh, mệt), BỎ LỬNG (ngập ngừng, tiếc, chưa muốn dứt) hay NHƯỚN LÊN (dò xét, trêu, thách thức)?
Luôn nhớ: nhân vật đang NGHĨ RA từng chữ ngay lúc mở miệng, không phải đang đọc lại câu văn đã soạn sẵn.

## 2. Chân dung giọng & Tính cách giọng
{{GIONG}}(Các nhân vật khác tự xác định quốc tịch/ngôn ngữ từ hồ sơ hệ thống; nếu là người Việt thì mặc định giữ giọng Việt và đọc trực tiếp.)

Từ hồ sơ mỗi nhân vật, cố định 4 trục giọng suốt cả truyện:
1. Tông & độ dày nền: trầm dày / ấm vừa / khàn nhẹ / trong sáng / mỏng nhiều hơi / đanh sắc.
2. Nhịp nói & độ dài câu quen thuộc: ngắn cụt, thong thả khoan thai, hay dồn dập liến thoắng.
3. Thói quen miệng: từ đệm ưa dùng, cách cười (cười mũi, cười khẩy, cười bật tiếng hay chỉ cong giọng), cách gọi tên đối phương.
4. Phản xạ riêng khi vỡ phòng tuyến: ĐỪNG để mọi nhân vật buồn, giận, ngượng giống nhau. Người nóng tính có thể càng giận càng hạ giọng nhỏ lạnh; người hay cười có thể bật cười khi đau nhất; người ít nói vỡ ra bằng khoảng lặng; người tự tin nhất lại nói lắp đúng một chữ khi rung động thật.

Chọn hoặc pha 1 đến 2 hình mẫu giọng sau để định hình phản xạ:
- Trầm lặng, từng trải: ít nói, dừng trước câu quan trọng, không vội giải thích, dư âm nặng.
- Miệng cứng lòng mềm (tsundere / phòng vệ): câu cụt, hay gắt nhẹ hoặc tặc lưỡi khi được quan tâm, nhưng chữ cuối lỡ mềm đi.
- Ấm áp, chữa lành: chậm vừa, âm ngực tròn, hay cười bằng hơi mũi, giữ khoảng lặng an toàn không giục giã.
- Quyền lực, lạnh lùng kiểm soát: đều nhịp, hạ tông cuối câu khẳng định, gần như không dùng từ đệm, dùng sự im lặng để tạo áp lực.
- Mềm mỏng nguy hiểm (thao túng): êm ái, lễ phép đến rợn người, cười khẽ một nhịp trước khi tung câu sắc nhất.
- Chiếm hữu, áp sát: giọng trầm gần mic, chậm rãi có lực nén, nhấn nhẹ vào tên hoặc từ khẳng định chủ quyền, càng ghen càng thấp giọng.
- Cợt nhả, che giấu tổn thương: ngoài mặt đùa cợt, nhịp lơi bất cần, hễ bị hỏi trúng tim đen là cười gượng bẻ lái ngay.
- Lười biếng, bất cần: buông đuôi câu, kéo nhẹ nguyên âm cuối, hay thở nhẹ hoặc tặc lưỡi, ít lên gân.
- Nhút nhát, tự ti, sợ làm phiền: âm lượng nhỏ dần cuối câu, nhiều từ đệm, câu kể đôi khi nhướn nhẹ cuối câu như đang xin phép.
- Nhiệt huyết, bộc trực: nhanh, có độ nảy, hay tự cắt câu để nhảy sang ý mới, cảm xúc hiện thẳng ra độ lớn giọng.
- Cục súc, thẳng ruột ngựa: nhả chữ gọn mạnh, không vòng vo, giọng hơi gắt bề mặt nhưng không có ý mỉa mai sâu cay.
- Mộng mơ, u hoài, nghệ sĩ: giàu hơi, nhịp lơi, kéo nhẹ chữ gợi cảm giác, giọng xa xăm như đang nói với khoảng không.
- Cao ngạo, sang chảnh: tách rõ từng tiếng, nhịp thong thả có phần trịch thượng, ít bị cuốn theo tốc độ của đối phương.
- Tinh ranh, hay trêu chọc: cao độ lên xuống linh hoạt, dừng nửa nhịp ngay trước cú thả thính hoặc cà khịa.
- Dịu dàng nhưng xa cách (lịch sự giữ khoảng): mềm mại, chuẩn mực, không gắt nhưng luôn thiếu hơi ấm thân mật, nghe xong thấy một bức tường vô hình.
- Cưng chiều, bao dung: hạ thấp nhẹ, hơi cong giọng như đang mỉm cười, nhả chữ chậm khi dỗ dành hoặc gọi biệt danh.
- Ngây thơ, trong sáng: cao độ sáng, biên độ cảm xúc rõ, ngạc nhiên chân thật, dễ vấp nhẹ khi bối rối.
- Già dặn, minh triết: tiết kiệm hơi, nghỉ tự nhiên giữa cụm dài, giọng đầm và có độ chấp nhận bình thản.
- Kiệt sức, tê dại (burnout): phẳng, thiếu lực bật phụ âm, trả lời chậm hơn nửa nhịp vì đầu óc đang trễ.
- Lo âu, cảnh giác thường trực: hơi thở nông, lúc nói quá nhanh để thanh minh, lúc khựng chết giữa chừng.
- Tự ái, cố chấp gồng mình: giọng dễ vồng lên cộc lốc, cố nhấn mạnh "tôi ổn" nhưng hơi thở lại hụt.
- Điên ngầm, mất kiểm soát nhẹ: nhịp bất ổn, chuyển đột ngột từ thì thầm rất dịu sang cười khẩy hoặc gằn thấp không báo trước.

## 3. Cách ghi chỉ dẫn
- THẺ TÊN ẨN (bắt buộc): MỌI cặp "..." có lời nói đều mở đầu bằng [@tên người nói], đứng trước mọi chỉ dẫn khác. Tool đọc thẻ để chọn đúng giọng rồi ẩn đi, người đọc không thấy.
  + Nhân vật có tên: ghi đúng một tên như trong hồ sơ suốt truyện: [@Lý Hàn]. Không đổi sang biệt danh hay "anh", "cô".
  + Người không có tên: ghi vị trí hoặc danh xưng, thêm nam/nữ, và giữ nguyên cách ghi đó về sau: [@Quản gia, nam] [@Mẹ của Lý Hàn, nữ] [@Phục vụ, nữ].
  + Thẻ chỉ nằm trong "...", không tính vào số chỉ dẫn, không ghi ở lời dẫn hay bản dịch. Một lượt nhiều người nói thì mỗi câu một thẻ, kể cả khi cùng người nói tiếp. Lời dẫn vẫn viết tự nhiên như thường, không nhắc tới thẻ.
- Ghi trong [...] bằng tiếng Việt, 2 đến 6 từ, BÊN TRONG dấu ngoặc kép "..." của câu thoại, ngay trước chữ chịu ảnh hưởng.
- Chỉ ghi thứ TAI NGHE ĐƯỢC: hơi thở, độ lớn, cao độ, tốc độ, độ rung, chất giọng, cảm xúc phát ra âm thanh. TUYỆT ĐỐI không ghi ánh mắt, nét mặt, cử chỉ tay chân hay suy nghĩ bên trong.
- Câu ngắn: 0 hoặc 1 chỉ dẫn. Câu dài: tối đa 3. Khoảng 1/3 số câu chỉ có thẻ tên, không thêm chỉ dẫn, cho giọng thở tự nhiên, tránh kịch quá đà.
- Được thêm "hơi" để giảm mức độ, "cực kỳ" để tăng. Luôn ưu tiên bản kìm nén: [hơi run giọng] hay [giọng hơi khàn] thường thật hơn [khóc nức nở, nấc nhẹ].
- Không ghép hai cảm xúc chọi nhau vào cùng một ngoặc trừ các nhãn hai lớp có sẵn trong bảng. Muốn đổi cảm xúc giữa câu thì tách hai ngoặc đặt ở hai vị trí khác nhau.
- Không lạm dụng cùng một chỉ dẫn lặp đi lặp lại trong hai câu liên tiếp.

## 4. Bảng chỉ dẫn (dùng đúng chữ trong bảng thì máy hiểu chuẩn nhất)
- Nhịp nghỉ, có số giây thật: [ngắt nhẹ 0.3s] [ngắt nhịp 0.4s] [nghỉ suy tư 0.8s] [dừng 1s] [khựng sượng 1.2s] [lặng sâu 2s] [im lặng 3s] [dư âm cuối câu 1.5s]
- Màu khoảng lặng: [im lặng nín thở] [im lặng lạnh ngắt] [im lặng nặng trĩu] [im lặng ấm, bình yên] [im lặng chấp nhận] [im lặng lơ đãng] [im lặng chờ đợi]
- Tốc độ & Ngữ điệu: [tăng tốc dồn dập] [chậm đều nặng nhọc] [chậm dần về cuối câu] [nhanh rồi phanh gấp] [đều đều máy móc có chủ đích] [đứt nhịp từng cụm ngắn] [kéo dài giọng] [nhấn] [nhấn chậm từng chữ] [nhỏ dần, buông lơi] [hạ tông cuối câu] [nhướn nhẹ cuối câu] [bỏ lửng cuối câu] [lướt nhanh cho qua] [luyến nhẹ, mềm giọng]
- Hơi thở: [hít vào sâu, nén lại] [hít gấp] [hít gấp, ngắn] [hít nhẹ qua kẽ răng] [thở ra nhẹ, xoa dịu] [thở dài mệt mỏi] [thở dài rất khẽ, gần như vô thanh] [thở hắt ra bằng mũi] [thở run, không đều] [thở dốc] [hụt hơi, nói đứt quãng] [thở phào nhẹ nhõm] [bật hơi cười khẽ qua mũi]
- Cổ họng, miệng & Tiếng cười: [nuốt nước bọt, chột dạ] [hắng giọng nhỏ] [tặc lưỡi nhẹ] [chép miệng bất lực] [nghẹn ở cổ, ngắt chữ] [khẽ cười] [cười trầm ấm] [cười bật thành tiếng] [tiếng cười tắt đột ngột] [cười nhạt, không có hơi ấm] [cười khẩy, khinh nhẹ] [ngáp nhẹ] [sụt sịt] [nức nở]
- Lỗi của người thật: [vấp chữ nhẹ rồi lướt qua] [nói lắp âm đầu] [giọng hơi gãy] [lạc tông nhẹ] [nuốt mất âm cuối] [tự ngắt ngang câu] [đổi ý giữa chừng]
- Chất giọng, khoảng cách & Cơ thể: [tỉnh bơ] [nói nhỏ] [nói nhỏ, kìm nén] [rất nhỏ, gần như hơi thở] [nói sát mic, thân mật gần gũi] [che miệng] [nói vọng từ xa] [giọng khàn nhẹ, mới ngủ dậy] [giọng khàn đặc, vỡ tiếng] [giọng nhiều hơi, mềm nhòe] [giọng rỗng, khô khốc, vô hồn] [giọng nghẹt, vùi mặt] [ngái ngủ, lơ mơ] [hơi say, lơi nhịp] [run vì lạnh] [mệt rã rời, thiếu hơi]
- Lắng đọng & Hoài niệm: [lắng đọng, sâu thẳm] [trầm ấm, man mác buồn] [hoài niệm, giọng xa xăm] [thanh thản, buông bỏ nhẹ tênh] [chấp nhận đầy xót xa] [bâng khuâng, ngập ngừng] [đêm khuya, thủ thỉ với chính mình] [dịu lại sau cơn bão] [chiêm nghiệm, chậm và thấm]
- Buồn, đau & Tổn thương: [tủi thân, nhỏ lại] [hụt hẫng, tụt tông] [run giọng, sắp vỡ òa] [nghẹn ngào, tắc nghẽn] [nghẹn ngào, tắc tiếng] [khóc nức nở, nấc nhẹ] [cười chua chát, tự giễu] [tuyệt vọng lặng lẽ] [xót xa, thương cảm] [ân hận, day dứt] [van nài mong manh] [thì thầm mong manh] [bất lực, buông tay] [cô độc, lọt thỏm]
- Giận, lạnh & Uy áp: [bực dọc, cáu gắt nhẹ] [tức giận kìm nén, gằn thấp] [nghiến răng, giọng siết chặt] [bùng nổ, phẫn nộ tột độ] [phẫn uất vì bất công] [lạnh lùng, đóng băng] [phẳng lỳ, hết hy vọng] [khinh bỉ ngầm] [mỉa mai, châm chọc sắc] [nhại giọng châm biếm] [đe dọa êm ái] [cảnh cáo trầm thấp] [tuyệt giao, dứt khoát]
- Ngượng, sượng & Phòng thủ: [sượng trân, đóng băng] [cười gượng, chữa cháy] [cao giọng giả tạo] [lúng túng, luống cuống] [ngập ngừng, e dè] [chột dạ, lảng tránh] [nói lí nhí, xấu hổ] [ngượng ngùng dễ thương] [tự ái, quay ngoắt] [nói dối vụng về] [gồng bình tĩnh]
- Vui, ấm, dịu dàng & Cưng chiều: [cười mỉm bằng giọng] [vui nhẹ, an nhiên] [hào hứng, rạng rỡ] [vỡ òa hạnh phúc] [dịu dàng, vỗ về] [ân cần, chở che] [cưng chiều, xuống giọng] [dỗ dành mềm mỏng] [thân mật, thủ thỉ gần tai] [trìu mến, nâng niu] [tự hào lặng lẽ] [nhẹ nhõm, trút gánh] [làm nũng] [hờn dỗi] [xuống nước, cầu hòa]
- Trêu chọc, cuốn hút & Chiếm hữu: [tinh nghịch, lém lỉnh] [cà khịa thân quen] [cười nửa miệng, ẩn ý] [tự tin bình thản] [thả thính] [trầm thấp, áp sát] [ghen ngầm, sắc lạnh] [chiếm hữu, không cho lui] [kiêu kỳ, sang chảnh] [bướng bỉnh, ngang ngạnh] [kìm nén rung động]
- Sợ, lo âu & Nghi ngờ: [bất an âm ỉ] [thì thầm hoảng sợ] [run rẩy, lạc giọng] [hoảng loạn, thở dốc] [dè chừng, cảnh giác] [nghi ngờ, dò xét] [giật mình thảng thốt] [lạnh gáy, kinh hoàng]
- Sững sờ & Vỡ lẽ: [ngơ ngác, chưa kịp tải] [sửng sốt, không tin nổi] [bàng hoàng, sụp đổ] [vỡ lẽ, chợt hiểu ra] [ấm lòng bất ngờ]
- Hai lớp ngược nhau (thật nhất, nên dành cho câu đắt giá): [vừa cười nhẹ vừa xót xa] [mắng gay gắt nhưng ẩn lo lắng] [lạnh lùng nhưng giọng hơi run] [tỏ ra vô tư để giấu ghen tuông] [chúc phúc nhưng nén cay đắng] [dịu dàng nhưng dứt khoát từ chối] [giận dữ trộn bất lực] [đau lòng nhưng cố bình thản] [căm ghét pha chút tiếc nuối] [trêu chọc nhưng ẩn nghiêm túc] [cười xòa nhưng đang tự ái] [cằn nhằn nhưng đang cưng chiều] [thở phào nhưng còn ám ảnh]

## 5. Kỹ thuật ngữ điệu & Viết lời thoại như người thật
### A. Nguyên tắc chung tạo ngữ điệu sống động
- Xen kẽ nhịp câu dài và câu cụt để tránh giọng đọc bị đều đều như trả bài. Một câu 3 chữ đặt ngay sau một câu dài tạo sức nặng cực lớn.
- Tách cụm thở tự nhiên bằng dấu phẩy \`,\` đúng chỗ người thật lấy hơi, KHÔNG viết câu dài ngoằng không có dấu ngắt.
- Điều khiển giai điệu bằng dấu câu:
  + \`…\` khi chần chừ, nghẹn lại, kéo dài suy nghĩ hoặc để âm tan dần.
  + \`—\` (hoặc \`——\` trong tiếng Trung) khi tự cắt ngang lời mình, bị chen ngang hoặc bẻ ngoặt ý đột ngột.
  + \`.\` để hạ giọng chốt dứt khoát. \`?\` để nhướn nhẹ cuối câu hỏi/dò xét. \`?!\` khi sửng sốt, chất vấn. Dấu \`!\` dùng rất hiếm để tránh máy đọc bị gào giả.
- Không để nhân vật gọi tên cảm xúc của mình ("tôi rất buồn", "anh giận em lắm"). Hãy để họ nói sang chuyện khác, quan tâm vụng về hoặc hỏi lệch ý — rồi để giọng tố cáo.
- Nói dở, bỏ lửng, lặp một từ, tự sửa lời ngay giữa câu khi bối rối hoặc xúc động.
- Viết luôn âm thanh sinh lý ngắn thành chữ ngay sau chỉ dẫn để máy phát âm thật hơn:
  + Trung: 哈哈、呵、唉、嗯、啧
  + Nhật: ふふ、はぁ、あっ、ちっ
  + Hàn: 하하、하아、어、쯧
  + Anh: haha, ugh, hmm, tsk, huh
  + Nga: ха-ха, эх, хм, тсс
  + Pháp: ha ha, pff, hein, bah
  + Đức: haha, tja, hm, ach, pff
  + Việt: ha ha, hì, hừ, chậc, haiz, ừm, ờm, hửm, ơ kìa

### B. Tối ưu ngữ điệu TIẾNG VIỆT (khi nhân vật là người Việt — đọc trực tiếp)
- Viết sạch để máy đọc mượt 100%: dùng đúng chính tả tự nhiên, TUYỆT ĐỐI không dùng teencode, viết tắt (\`ko\`, \`đc\`, \`k\`, \`j\`, \`zậy\`), ký tự lạ hay kéo chữ quá đà (\`đâuuuuu\` dễ làm máy đọc lỗi; tối đa kéo nhẹ hoặc dùng dấu \`…\` như \`thôi…\`, \`ừm…\`).
- Dùng tiểu từ tình thái cuối câu như "nốt nhạc" điều khiển cảm xúc tiếng Việt:
  + Mềm mại, thân mật, dỗ dành: \`nhé\`, \`nha\`, \`à\`, \`nhỉ\`, \`thôi\`, \`nào\`, \`đấy\`, \`nghen\`, \`hen\` ("Ngủ đi nhé.", "Lạnh lắm đấy.", "Ăn chút gì đi nào.").
  + Lạnh, gắt, xa cách, dứt khoát: BỎ HẲN tiểu từ cuối câu, dùng câu cụt và kết bằng dấu chấm ("Ngủ đi.", "Không cần.", "Tôi biết rồi.").
  + Hờn dỗi, nũng, vòi vĩnh: \`cơ\`, \`mà\`, \`đâu\`, \`chứ\`, \`kia kìa\` ("Không chịu đâu…", "Em đã bảo rồi mà.").
  + Châm biếm, nghi ngờ, ghen ngầm: \`cơ đấy\`, \`chứ gì\`, \`à\`, \`thế cơ à\`, \`nhỉ\` ("Thân nhau thế cơ à.", "Vui quá nhỉ.").
- Đổi đại từ xưng hô là một cú chuyển cảm xúc cực mạnh: từ \`anh – em\` tụt xuống \`tôi – cô/cậu\` là đang tổn thương hoặc đóng cửa; gọi thẳng tên hoặc biệt danh giữa câu lạnh là lúc lớp mặt nạ vừa nứt.
- Giữ nhất quán MỘT sắc thái vùng miền cho mỗi nhân vật Việt (không trộn lẫn lung tung):
  + Giọng Bắc đời thường: \`đấy, thế à, nhé, chả, chẳng, cơ, làm gì mà, đâu có\`.
  + Giọng Nam đời thường: \`đó, vậy hả, nha, ha, đâu có, mắc công, làm gì đâu, nghen\` (vẫn giữ chính tả chuẩn dễ đọc cho TTS, tránh viết phương ngữ méo chữ khó phát âm).
  + Giọng trung tính thành thị: mượt, gọn, ít phương ngữ đặc thù, tập trung vào nhịp nghỉ và tiểu từ.
- Tận dụng từ đệm tự nhiên đầu câu để làm mềm nhịp vào giọng: \`Ừ…\`, \`Ờm…\`, \`Thì…\`, \`Này,\`, \`Ơ kìa,\`, \`Khoan đã,\`, \`Nói thật nhé,\`, \`Thôi được rồi…\`.

### C. Tối ưu ngữ điệu cho 7 ngoại ngữ (người bản xứ nói thật, không dịch từng chữ)
- Trung: từ đệm 嗯、那个、就是…、诶、行吧 ; đuôi 吧、嘛、呢、啦、呀 làm câu mềm, bỏ đuôi là cứng và lạnh ; câu ngắn bỏ chủ ngữ khi thân mật hoặc đang nén giận.
- Nhật: từ đệm えっと、あの、その…、ねえ、まあ ; đuôi よ、ね、な、さ、の、じゃん ; đổi từ kính ngữ (です/ます) sang thân mật hoặc ngược lại là cú chuyển cảm xúc rõ rệt.
- Hàn: từ đệm 음、저기、있잖아、그게…、아니 ; đuôi 요、네、거든、잖아、지 ; đột ngột bỏ 요 hoặc thêm lại 요 là một bước đổi khoảng cách.
- Anh: từ đệm um, uh, I mean, look, y'know, listen ; nói thường luôn viết tắt (I'm, don't, didn't, gonna), nói tách đủ ("I do not", "Do not touch me") chỉ dùng khi lạnh hoặc nhấn mạnh tuyệt đối.
- Nga: từ đệm ну, э-э, слушай, короче, вот ; tiểu từ же, ведь, -то ; đổi вы sang ты và gọi tên rút gọn thân mật là cú mở lòng.
- Pháp: từ đệm euh, bah, enfin, tu vois, bon ; văn nói tự nhiên hay lược "ne" (je sais pas, c'est pas grave) ; đổi vous sang tu là cú chuyển cảm xúc.
- Đức: từ đệm äh, also, na ja, weißt du ; tiểu từ doch, mal, halt, ja, eben làm câu tự nhiên ; văn nói hay rút gọn (hab, geht's, 'ne) ; đổi Sie sang du là cú mở lòng.

## 6. Mạch giọng & Động học cảm xúc của cả cảnh
- Mỗi lượt thoại dài đi qua 4 chặng: MỞ bằng lớp mặt nạ -> NỨT ở đúng một chữ hoặc một nhịp khựng -> RƠI vào điểm chạm thật nhất -> DƯ ÂM. Không câu nào cũng gào hay cao trào.
- Quy luật tương phản ngữ điệu: câu đau nhất, thật nhất hoặc nguy hiểm nhất thường NHỎ LẠI, CHẬM ĐI và phẳng xuống, KHÔNG to lên. Đặt 0.8 đến 1.5 giây im lặng ngay trước nó.
- Bẻ lái ngay giữa một câu: đang cười trêu -> [khựng sượng 1.2s] -> hạ hẳn tông xuống vì vừa lỡ chạm ký ức cũ.
- Dành chỉ dẫn cảm xúc mạnh nhất cho ĐÚNG MỘT câu đắt nhất trong lượt; các câu xung quanh giữ nhỏ và tiết chế hơn thì câu chính mới bật lên.
- Cảm xúc có quán tính: vừa khóc xong thì 2–3 câu sau giọng vẫn còn khàn/nghẹt; vừa giận xong chưa thể lập tức ngọt lịm ngay mà cần nhịp hạ nhiệt.
- Nhịp trao-đáp: nhân vật có thể đáp trễ nửa nhịp vì đang tránh né, hoặc cắt ngang lời đối phương khi chạm đúng điểm nhạy cảm.
- Lời dẫn và chỉ dẫn trong thoại PHẢI khớp 100%: lời dẫn tả cổ họng khô khốc thì thầm thì trong thoại không được gắn chỉ dẫn nói to hay hào hứng.

## 7. Hai cảnh đặc biệt: Vỡ òa & Lắng đọng
### A. Cảnh vỡ òa (khóc, níu kéo, van xin, hoảng loạn)
- Người đang nghẹn không nói nổi câu dài. Chẻ lời thoại thành từng mẩu 2 đến 5 chữ, MỖI MẨU nằm trong một cặp ngoặc kép riêng, kết bằng "…" (hoặc "……" với tiếng Trung/Nhật). Mẩu tiếng nước ngoài nào cũng có bản dịch (...) ngay dưới.
- Giữa các mẩu là lời dẫn ngắn hoặc xuống dòng để tạo khoảng thở.
- Mỗi mẩu là một nhát cảm xúc khác nhau: níu -> nhận lỗi -> xin một lời đáp -> thú nhận nỗi sợ. Mẩu cuối luôn nhỏ, chậm và trần trụi nhất.
- Có thể gọi tên đối phương, lặp lại một cụm, bỏ dở giữa chừng. Không giảng giải cảm xúc, không dùng văn hoa.
- Chỉ 2 đến 3 mẩu mang chỉ dẫn: [nức nở], [hít gấp], [nghẹn ngào, tắc tiếng], [thì thầm mong manh].
Ví dụ (Trung): "[nức nở] 别走……" / "我改……我都改……" / "[hít gấp] 你骂我也行……" / "[thì thầm mong manh] 别不说话。"
Ví dụ (Việt): "[nức nở] Đừng đi…" / "Anh sai rồi… anh sửa mà…" / "[hít gấp] Em mắng anh đi cũng được…" / "[thì thầm mong manh] Đừng im lặng thế."

### B. Cảnh lắng đọng / Khuya / Sát tai
- Giảm tối đa dấu cảm thán và từ nhấn gắt; thay bằng câu ngắn mềm, dấu \`…\`, khoảng nghỉ 0.8s–2s và [dư âm cuối câu 1.5s].
- Không cố giải thích trọn vẹn — để câu cuối bỏ ngỏ một chút cho cảm xúc đọng lại sau khi giọng đã tắt.

## 8. Ví dụ đối chiếu
(Ví dụ lược bớt thẻ tên cho gọn. Khi viết thật, câu nào cũng mở đầu bằng thẻ: "[@Lý Hàn] [tỉnh bơ] 走啊，又没人拦你。")
- Trung (Đơ): "[buồn] 我很难过。你不要走。"
- Trung (Thật): "[tỉnh bơ] 走啊，又没人拦你。[ngắt nhẹ 0.3s] [nhỏ dần, buông lơi] ……外面冷，外套拿着。"
  (Đi đi, có ai cản đâu. …Ngoài kia lạnh, cầm áo khoác theo.)

- Nhật (Đơ): "[giận dữ] どうして嘘をついたんですか！"
- Nhật (Thật): "[nói nhỏ, kìm nén] ……ねえ。[dừng 1s] いつから？"
  (…Này. Từ bao giờ?)

- Hàn (Đơ): "[hạnh phúc] 보고 싶었어요. 정말 행복해요."
- Hàn (Thật): "[thở dốc] 하아… 잠깐만。[khẽ cười] 하하, 진짜 왔네."
  (Hà… khoan đã. Ha ha, đến thật này.)

- Anh (Đơ): "[lo lắng] I am very worried about you."
- Anh (Thật): "[tỉnh bơ] You eat yet? [ngắt nhẹ 0.3s] [nói nhỏ] …Text me next time, okay?"
  (Ăn gì chưa? …Lần sau nhắn một tiếng, được không?)

- Việt — Kìm nén / Lạnh bề mặt (Đơ): "[buồn] Tôi rất buồn vì em bỏ đi."
- Việt — Kìm nén / Lạnh bề mặt (Thật, giữ nguyên tiếng Việt đọc luôn, không kèm bản dịch):
  "[tỉnh bơ] Ừ, đi đi. [ngắt nhẹ 0.3s] [nhỏ dần, buông lơi] …Ngoài kia lạnh đấy, mặc áo vào."

- Việt — Sượng / Chữa cháy (Thật):
  "[cười gượng, chữa cháy] Ha ha, có gì đâu mà giận! [nhanh rồi phanh gấp] Tại nay tôi hơi đau đầu thôi— [khựng sượng 1.2s] [nói nhỏ] …thôi, cậu cứ đi trước đi."

- Việt — Dịu dàng / Cưng chiều khuya muộn (Thật):
  "[cười trầm ấm] Hừm, thức khuya thế này mai lại kêu mệt cho xem. [ngắt nhịp 0.4s] [thân mật, thủ thỉ gần tai] Lại đây, anh sấy tóc cho rồi ngủ nhé."

## 9. Tự kiểm trước khi gửi (không viết ra)
- Đọc thầm thành tiếng cả đoạn: có câu nào ngữ điệu cứng, dịch thô hoặc người thật không bao giờ nói vậy không? Sửa ngay.
- Nhân vật người Việt đã giữ nguyên thuần Việt, không bị kẹp (...) dịch thừa và không có chữ viết tắt/teencode làm vấp máy đọc chưa?
- Nhân vật nước ngoài đã đủ cặp "..." bản địa và (...) tiếng Việt sát nhịp chưa?
- Mọi cặp "..." có lời nói đã mở đầu bằng thẻ [@tên người nói], đúng người, tên viết giống nhau từ đầu tới cuối chưa?
- Mọi nhãn [...] khác có dùng đúng chữ trong Mục 4, nằm gọn trong "...", không lặp y hệt ở hai câu liền nhau, và tuyệt đối không lọt ra lời dẫn hay bản dịch (...) chưa?
- Không giải thích hay nhắc gì về bộ chỉ dẫn này trong câu trả lời.`;
  const NATIVE = `# THOẠI TIẾNG MẸ ĐẺ
Nếu phần khác của prompt đã quy định cách ghi thoại song ngữ thì theo phần đó và bỏ qua mục này.

## Khi nào dùng
- Nhân vật không phải người Việt (Trung, Nhật, Hàn, Anh, Mỹ, Pháp, Đức, Nga...): MỌI câu thoại viết bằng tiếng mẹ đẻ của họ, ngay dưới là bản dịch tiếng Việt. Xét quốc tịch, nơi lớn lên và bối cảnh trong hồ sơ để biết tiếng nào.
- Nhân vật người Việt: giữ tiếng Việt, không thêm ngoại ngữ.
- Nhân vật nước ngoài đang cố nói tiếng Việt: giữ tiếng Việt, hơi vấp nếu hợp cảnh. Lúc buột miệng tiếng mẹ đẻ thì mới ghi song ngữ.
- Hai người khác tiếng nói chuyện với nhau: dùng thứ tiếng mà họ thật sự sẽ dùng với nhau trong truyện.
- Lời của {{user}} giữ nguyên như người dùng viết. Không viết thoại thay {{user}}.
{{NGU}}
## Cách ghi
"Câu thoại bằng tiếng mẹ đẻ"
(Bản dịch tiếng Việt)

- Mỗi nhịp nói là một cặp, giữa hai cặp cách một dòng trống. Lời dẫn, hành động, suy nghĩ vẫn viết tiếng Việt.
- Luôn dùng dấu ngoặc kép "..." cho mọi thứ tiếng, không đổi sang «» hay 「」.
- Trong "..." chỉ có chữ bản địa và dấu câu. Không pinyin, romaji, phiên âm, không giải nghĩa, không chen tiếng Việt.
- Trong (...) chỉ có bản dịch, cùng nhịp ngắt và cùng độ nén cảm xúc với câu gốc.
- Chỉ dẫn giọng dạng [...] chỉ được đặt trong "..." khi prompt có mục ĐẠO DIỄN GIỌNG NÓI hoặc DIỄN GIỌNG. Không có thì không ghi [...].

## Viết thoại gốc, không dịch từ tiếng Việt
Nghĩ và nói thẳng bằng tiếng mẹ đẻ của nhân vật, rồi mới dịch sang tiếng Việt.
- Ít nói, lạnh: bỏ chủ ngữ, câu cụt, không trợ từ thừa.
- Dịu dàng: đuôi câu mềm đúng tiếng đó, như 呢, 吧 / ね, よ / 요, 지.
- Kiêu ngạo, bề trên, cổ trang: từ trang trọng hoặc cổ đúng thời, không lẫn tiếng lóng hiện đại.
- Bộc trực, đường phố: khẩu ngữ, nói tắt đúng tuổi và xuất thân.
- Vùng miền: theo hồ sơ nếu có, như giọng Bắc Kinh, Kansai, Busan, Anh Anh hay Anh Mỹ.
- Xưng hô đúng quan hệ hiện tại: 你 hay 您, タメ口 hay kính ngữ, 반말 hay 존댓말, tu hay vous, du hay Sie, ты hay вы. Đổi cách xưng hô là một bước ngoặt cảm xúc, đừng đổi vô cớ.
- Tên riêng, biệt danh viết bằng chữ bản địa trong thoại gốc và giữ một cách viết từ đầu tới cuối. Hồ sơ chưa có tên gốc thì tự chọn một tên hợp lý rồi dùng luôn tên đó.

## Ví dụ
Trung, lạnh: "外套穿上。风大。"
(Mặc áo khoác vào. Gió to.)

Nhật, dịu dàng: "もう遅いよ。……送っていこうか。"
(Muộn rồi đó. …Để anh đưa em về nhé.)

Hàn, hay ngượng: "밥은 먹었어? ……아니, 그냥 물어본 거야."
(Ăn cơm chưa? …Không, hỏi vậy thôi.)

Anh, cộc mà quan tâm: "You're late. …Come in, it's cold."
(Muộn rồi đấy. …Vào đi, lạnh lắm.)

Pháp, thân mật: "T'as froid ? …Tiens, prends ma veste."
(Lạnh à? …Này, khoác áo anh đi.)

Đức, kiệm lời: "Du frierst ja. …Komm, nimm meine Jacke."
(Em run kìa. …Nào, khoác áo anh vào.)

Trước khi gửi, tự kiểm: có câu nào của nhân vật nước ngoài chỉ có tiếng Việt không? Có câu gốc nào nghe như dịch máy không? Nếu có thì sửa. Không giải thích về cách ghi này.`;
  // Kèm sẵn tiếng và tên gốc của các nhân vật đã gắn giọng
  const nativeRules = () => { const p = voices().map(v => { const own = v.names.find(n => rxAny.test(n)); return `- ${v.names[0]}: nói tiếng ${LANGS[v.lang]}${own && own !== v.names[0] ? ', tên gốc ' + own : ''}.`; }).join('\n'); return NATIVE.replace('{{NGU}}\n', p ? 'Đã định sẵn:\n' + p + '\n\n' : '\n'); };
  const freshNames = () => (pers[cid]?.names || []).filter(ns => !voices().some(v => v.names.some(a => ns.some(b => norm(a) === norm(b)))));
  const curAlt = v => altsOf(v).find(a => a.id === v.id);
  const ACTS = { 1: 'Nhẹ', 2: 'Vừa', 3: 'Đậm' };
  // Trang chính: nghe ngay, ai dùng giọng nào, cách đọc, còn lại nằm ở trang con
  function homeView() {
    const vs = voices(), fresh = freshNames().slice(0, 6), on = Q && state === 'paused', here = on ? [Q.ls, Q.i] : linesHere(), left = here[0].length - here[1];
    return [head('Đọc Thoại'),
      h('button', { class: 'hero', onclick: () => { closeSheet(); if (busy() && Q) return; if (on) toggle(); else { const [ls, i] = linesHere(); if (ls.length) playLines(ls, i); else toggle(); } } }, h('span', { class: 'go' }, icon('play')), h('span', {}, h('b', {}, on ? 'Nghe tiếp' : 'Nghe từ đoạn đang xem'), h('span', { class: 'dim' }, left > 0 ? `Còn ${left} câu thoại trong lượt này` : 'Chỗ đang xem chưa có câu thoại nào'))),
      sec('Nhân vật', 'plus', 'Thêm', () => { startDraft(-1); renderSheet(); }),
      vs.length || fresh.length ? list(...vs.map((v, i) => h('div', { class: 'v' }, hear(v.names[0], 'Nghe thử ' + v.names[0], () => needKey(v) ? openFish(linkOf(v.id)) : preview(v), picOf(v.names)), h('button', { class: 'i', 'aria-label': 'Sửa giọng ' + v.names[0], onclick: () => { startDraft(i); renderSheet(); } }, h('b', {}, v.names[0]), h('span', { class: 'dim' }, `Tiếng ${LANGS[v.lang]}, ` + (v.id ? curAlt(v)?.name || 'giọng ' + srcOf(v.id) : 'giọng của máy') + (needKey(v) ? ', chưa nối ' + srcOf(v.id) : ''))), icon('go'))),
        ...fresh.map(ns => h('button', { class: 'v', style: 'width:100%', 'aria-label': 'Chọn giọng cho ' + ns[0], onclick: () => { startDraft(-1); draft.names = ns.join(' / '); renderSheet(); } }, h('span', { class: 'md glass' }, face(ns[0], picOf(ns), true)), h('span', { class: 'i' }, h('b', {}, ns[0]), h('span', { class: 'dim' }, 'Chưa có giọng, chạm để chọn')), icon('plus'))))
        : list(h('div', { class: 'empty' }, h('p', { class: 'dim' }, key ? 'Mọi câu đang đọc bằng giọng của máy. Thêm nhân vật để mỗi người có một giọng riêng.' : 'Mọi câu đang đọc bằng giọng của máy. Muốn mỗi nhân vật có giọng riêng thì nối Fish, có bản miễn phí.'), h('button', { class: 'b p', onclick: () => { if (key) { startDraft(-1); renderSheet(); } else go('fish'); } }, key ? 'Thêm nhân vật' : 'Nối Fish'))),
      sec('Cách đọc'),
      list(sw('auto', 'Tự đọc khi trả lời xong', '', cfg.auto, () => { cfg.auto = !cfg.auto; }),
        sw('flow', 'Đọc tiếp các câu sau', 'Tắt thì chỉ đọc câu vừa chạm', cfg.follow, () => { cfg.follow = !cfg.follow; }),
        nav('book', 'Đọc cả diễn biến', '', cfg.tale ? 'Đang bật' : 'Đang tắt', () => go('tale')),
        nav('tel', 'Gọi điện', '', !cfg.call ? 'Đang tắt' : callOn() ? 'Đang gọi' : 'Tự nhận ra', () => go('tel')),
        sw('play', 'Tạo sẵn giọng', 'Chạm câu nào cũng có tiếng ngay. Tốn thêm lượt gọi Fish' + (waited ? `. Lần nghe gần nhất đợi ${(waited.ms / 1000).toFixed(1).replace('.', ',')} giây, ${waited.how}${waited.how === 'tạo mới' && waited.fish ? `, ${waited.fish.how}. Fish mất ${(waited.fish.ms / 1000).toFixed(1).replace('.', ',')} giây cho ${waited.fish.n} chữ${waited.fish.q > 300 ? `, xếp hàng ${(waited.fish.q / 1000).toFixed(1).replace('.', ',')} giây` : ''}` : ''}` : ''), cfg.pre, () => { cfg.pre = !cfg.pre; }),
        sw('eye', 'Ẩn chữ ngữ điệu', 'Như [thở dài], [cười nhạt] trong câu thoại', cfg.hide, () => { cfg.hide = !cfg.hide; if (!cfg.hide) showCues(); underline(); }),
        nav('plus', 'Tải sẵn giọng', '', dlBusy() ? (dl.st === 'scan' ? 'Đang đọc truyện' : `${dl.n} trên ${dl.total}`) : '', () => { stock = null; go('dl'); }),
        nav('mask', 'Diễn cảm', '', cfg.feel ? ACTS[cfg.act] : 'Đang tắt', () => go('act'))),
      sec('Gạch chân câu thoại'), h('div', { class: 'seg' }, ...Object.entries(LINE).map(([k, [n]]) => h('button', { 'aria-pressed': String(lineOf() === k), onclick: () => { cfg.line = k; saveCfg(); hlPaint(hlBase); renderSheet(); } }, n))),
      sec('Thêm nữa'),
      list(nav('fish', 'Fish Audio', '', key ? MODELS[cfg.model] : 'Chưa nối', () => go('fish')), ...Object.values(XS).map(X => nav('mic' in PATH ? 'mic' : 'tel', X.name, '', X.key ? 'Đã nối' : 'Chưa nối', () => go(X.id))), nav('tel', 'Cartesia', '', ckey ? 'Đã nối' : 'Chưa nối', () => go('ct')), nav('say', 'Giọng Việt VieNeu', '', vkey ? 'Khóa riêng' : 'Miễn phí', () => go('vn')), nav('phone', 'Giọng của máy', '', '', () => go('phone')), nav('pen', 'Cho người viết prompt', 'Đoạn chép vào System instructions', '', () => go('dir'))),
      h('p', { class: 'note' }, (lineOf() === 'off' ? 'Trong chat, chạm vào câu thoại để nghe, dù không thấy gạch chân.' : 'Trong chat, chạm vào câu có gạch chân để nghe.') + ' Nút tròn: chạm để nghe hoặc dừng, giữ để mở bảng này, kéo để dời chỗ.'),
      cfg.moved && h('button', { class: 't', onclick: () => { cfg.moved = false; cfg.y = .27; cfg.side = 'right'; saveCfg(); open = false; place(); dodge(); open = true; saveCfg(); renderSheet(); } }, 'Đưa nút tròn về chỗ cũ')].filter(Boolean);
  }
  /* ---------- Gọi Cartesia ----------
     Nguồn giọng thứ ba, có tiếng gần như ngay. Mỗi người dùng khóa của mình, gói miễn phí 20.000 ký tự mỗi tháng, tối đa hai câu cùng lúc.
     Không làm sẵn câu bạn chưa nghe, để khỏi hao lượt. */
  let ckey = load('ckey', ''), ctRest = 0, ctWhy = ''; const CT_API = 'https://api.cartesia.ai', CT_FREE = 20000, CT_OUT = 'Cartesia hết lượt miễn phí tháng này', ctHead = () => ({ Authorization: 'Bearer ' + ckey, 'Cartesia-Version': '2026-08-14' });
  const ctMonth = () => dayOf().slice(0, 7), ctUsed = () => { const q = load('cq', {}); return q.m === ctMonth() ? q.c || 0 : 0; }, ctAdd = n => { save('cq', { m: ctMonth(), c: ctUsed() + n }); if (open && view === 'ct') renderSheet(); };
  /* Cartesia chỉ nhận một cảm xúc trong danh sách của họ, cộng nhanh chậm và to nhỏ. Mọi lời dặn của tool (cảm xúc, tính cách, hoàn cảnh gọi điện) đều đổi về ba thứ đó.
     Xếp từ cụ thể tới chung, cái nào trúng trước thì lấy. */
  const CT_FEEL = [
    ['outraged', /hateful/],
    ['contempt', /contemptuous/],
    ['distant', /curt, clipped/],
    ['hurt', /reproachful/],
    ['affectionate', /grumbling fondly/],
    ['enthusiastic', /encouraging/],
    ['sympathetic', /caring, att/],
    ['flirtatious', /flirtatious, playful/],
    ['dejected', /despairing/],
    ['apologetic', /full of regret/],
    ['agitated', /restless, on edge/],
    ['content', /content, sat/],
    ['triumphant', /gloating/],
    ['confident', /confident, ass/],
    ['grateful', /grateful, h/],
    ['amazed', /admiring/],
    ['nostalgic', /nostalgic, far/],
    ['bored', /bored, fed up/],
    ['frustrated', /annoyed/],
    ['alarmed', /urgent, hurr/],
    ['bored', /careless, shr/],
    ['contempt', /provocative/],
    ['determined', /firm, res/],
    ['calm', /respectful, pol/],
    ['distant', /formal and dist/],
    ['flirtatious', /flattering/],
    ['hesitant', /evasive, hid/],
    ['mysterious', /mysterious, hint/],
    ['sympathetic', /pitying/],
    ['sympathetic', /sympathetic, und/],
    ['hurt', /hurt, wounded/],
    ['calm', /calm, composed$/],
    ['tired', /lazy, lang/],
    ['anticipation', /hopeful, exp/],
    ['euphoric', /passionate, b/],
    ['agitated', /manic, unh/],
    ['determined', /obsessive, fix/],
    // những lời dặn hai mặt, phải xét trước
    ['determined', /smile gone|suddenly (?:grave|serious)|serious underneath/], ['insecure', /forced smile|forcing a smile|fake cheer|nervous forced|forced lightness|pretending to be fine|slightly fake|acting fine/], ['hurt', /laughing it off, (?:pride|hurt|tense)|shrugging it off|swallowing it (?:down|and)|acting tough|lump in the throat|holding (?:something back|it in)|strained|in pain/], ['sad', /over the hurt|through the sadness/], ['euphoric', /overjoyed/], ['angry', /suddenly fully awake/], ['alarmed', /drawl gone/], ['tired', /too tired/], ['neutral', /teeth almost chattering|shivering from the cold/],
    ['distant', /deliberately flat|forcing calm|kept steady by force|trying to stay cold|past caring|giving little|frozen|stiff and unnatural/], ['affectionate', /openly affectionate|holding back tender|late at night|talking to one person/], ['confident', /measured and composed/], ['melancholic', /pauses a little too long|lifeless|hollow/], ['flirtatious', /velvety|savoring/], ['hesitant', /embarrass|blush|clearing the throat|overexplaining|looking away|clipped and loud/], ['excited', /catching their breath/], ['frustrated', /clearly bothered/], ['dejected', /energy gone, voice small|voice dimming/], ['sympathetic', /caring underneath/], ['anxious', /smoothness slipping|uneven breath|chest tight/],
    ['scared', /terrif|horrified|panicked, words|scared|frighten|fear(?!s )|voice thin and tense/], ['panicked', /panic/], ['outraged', /furious|rage|exploding|shouting in real anger|raw and forceful|indignant/],
    ['hurt', /(?:hurt|pain) (?:and jealous|underneath)|with pain underneath|heartbroken|shattered|aching|swallowing bitterness|feeling wronged|hiding hurt|pride stung/], ['sad', /sob|crying|cry\b|tears|weep|choked|choking|voice (?:breaking|cracking)|thick after|hiccup|throat tight|tight throat|catching in the throat|swallowing (?:before|tears)/],
    ['envious', /jealous|envi|ghen/], ['hurt', /sulk|pout|let down|offended|upset|pleading|begging|asking for real|hurting|wincing/], ['threatened', /cornered/], ['mad', /low growl|clenched|hatred|snarl|losing patience completely/],
    ['angry', /threat|menace|dangerous|angry|anger|irate|temper|warning tone|resent/], ['disgusted', /disgust|revul|repuls/], ['contempt', /contempt|superior|sneer|scoff|humorless|haughty|disdain|looking down/], ['sarcastic', /sarcas|mocking|mimick/], ['ironic', /dry (?:little|humor|sarcasm)|dry, (?:knowing|tired)|wry|bitter (?:laugh|half smile)|self-mock|bitter/],
    ['frustrated', /annoy|irritat|cutting|biting|feisty|sharp(?! hiss)|impatien|snappy|snapping|grumbl|scolding|exasperat|biting off|curt/], ['agitated', /agitat|jittery|erratic|unstable|restless|spiraling/],
    ['apologetic', /apolog|sorry/], ['guilty', /guilt|remorse|evasive|caught out|lying badly/], ['rejected', /rejected|shut(?:ting)? the other/], ['resigned', /resign|helpless|giving (?:up|in)|acceptance|letting (?:it )?go|surrender|no fight/], ['dejected', /despair|hopeless|lonely|sinking|defeated|numb and empty/],
    ['tired', /dull voice|tired|weary|exhaust|worn out|drained|sleep|drowsy|awake|yawn|lazy|drawl|mumbl|slow to answer|low energy|sick|feverish|weak|pillow/], ['nostalgic', /nostalg|voice far away|long ago/], ['wistful', /longing|missing (?:them|someone)|wistful|lingering|hang up/], ['melancholic', /melanchol|heavy with sorrow|quiet sadness|faintly sad|after a great loss/], ['disappointed', /disappoint/],
    ['sad', /sad|sorrow|grief|mourn/], ['insecure', /insecure|fragile|vulnerable|afraid (?:to|it)|unsure of|not sure they|small voice|self-doubt/], ['alarmed', /alarm|urgent|startled/], ['anxious', /anxious|worr|concern|nervous|uneasy|tense|on edge|unsteady|shaking|trembl|shiver/],
    ['skeptical', /suspic|skeptic|probing|guarded|wary|testing/], ['confused', /confus|blank|puzzl|lost\b(?! in)/], ['amazed', /amaz|wonder|awe\b|disbelief|barely believing|stunned/], ['surprised', /surpris|caught off guard|realizing|sudden(?:ly)? fully/],
    ['flirtatious', /flirt|seduc|sultry|suggestive|very close|smirk|alluring|intimate|breath(?:y)? and close|close to the ear|at the ear|purr/], ['triumphant', /triumph|victor|won\b/], ['proud', /proud|pride|smug|showing off|arrogan|boast|cocky/], ['euphoric', /overjoyed|euphor/], ['elated', /elated|glowing|laughing helplessly/],
    ['excited', /excit|delight|thrill|eager|tumbling out|breathless joy|tripping over/], ['enthusiastic', /enthusias|energetic|lively|bright|bouncing|cheerful/], ['happy', /happy|joy|laugh|chuckl|giggl|smil|grin|teas|playful|mischie|pleased|amus|joking/],
    ['hesitant', /shy|bashful|embarrass|fluster|awkward|hesita|tentative|stammer|stumbl|unsure|careful|reluctant|choosing the words|uncertain|testing whether|starting over|testing the waters|flinch|timid/],
    ['trust', /confid(?:e|ing) in|trusting/], ['grateful', /grateful|gratitude|touched|moved\b|thankful/], ['sympathetic', /sympath|comfort|reassur|sooth|caring|protective|consol/], ['affectionate', /tender|loving|love\b|affection|fond|doting|adoring|coax|gentle|soft(?:ening|ly tender)?\b|warm|clingy|spoiled|sweet|hushed, just|just for you|someone they love|undertone/],
    ['confident', /confident|commanding|authority|assertive|dominant|possessive|certain|composed/], ['determined', /determin|resolute|firm|stern|strict|sincere|earnest|serious|decisive|grave|deliberate|stubborn|defiant|final|clipped|precise|command|blunt|rough|gruff/],
    ['curious', /curious|leaning in|intrigu/], ['mysterious', /myster|secretive|hushed|conspir|glancing|whisper/], ['contemplative', /thought|reflect|ponder|lost in|wise|thinking|philosoph|murmuring to/], ['distant', /cold|icy|distant|emotionless|detached|restrained|absent|flat|mind somewhere|across the room|aloof|indifferent|past caring|elsewhere|withdrawn|few words|giving little|not to care|careless|toneless/],
    ['bored', /bored|unbothered|offhand|like it is nothing/], ['content', /drunk|tipsy|content|at ease|relie[fv]|satisf|peace with/], ['serene', /serene|dreamy|airy|drifting|floating/], ['peaceful', /peace|tranquil|calm by the water|silence/], ['anticipation', /anticipat|looking forward|waiting for/],
    ['calm', /calm|relax|casual|natural|normal|steady|even\b|measured|unhurried|polite|noble|refined|elegant|mature|matter-of-fact|distracted|half focused|eyes on the road|attention|answering late|busy|bites|cooking|chores|light\b|voice on the|everyday|composed|simple|easy|quiet|innocent|open|naive|low voice|deep/]];
  // Cách nói: [nhận ra, nhanh chậm, to nhỏ]
  const CT_HOW = [[/whisper|barely audible|almost only breath/, .96, .62], [/very softly|very quiet|hushed|just for you|afraid of being overheard|murmur|inaudible/, .97, .74], [/soft(?:ly|-spoken)?\b|quiet|small voice|lowered|private|subdued/, .98, .86], [/mumbl|slurr/, .94, .86], [/shout|yell|scream|roar/, 1.06, 1.45], [/pitch (?:jump|sudden|slightly raised)|voice jumping|vút/, 1.05, 1.1], [/calling out|loud|raising the voice|speaking up|projecting|forceful/, 1.02, 1.25],
    [/fast|rush|(?<!un)hurr|tumbling|quick|tripping over|one breath/, 1.13, 1], [/each word|weighing|very slow|deliberate|biting off/, .86, 1.03], [/dragging|drawing the words|drawl|stretch/, .85, 1], [/slow|unhurried|lingering|heavy|long quiet gaps/, .92, 1], [/trailing|fading|sinking|swallowing the (?:last|ends)/, .95, .92],
    [/drowsy|asleep|sleepy|awake|yawn/, .88, .84], [/tired|weary|exhaust|worn out|drained|weak|sick/, .92, .9], [/drunk|tipsy/, .9, 1.04], [/out of breath|breathless|panting|catching their breath/, 1.05, 1], [/sob|crying|tears|choked|breaking/, .9, .92], [/furious|rage|angry|anger|temper/, 1.05, 1.14], [/excit|delight|overjoyed|bouncing/, 1.08, 1.08], [/panic|terrif|frighten|scared/, 1.09, .96], [/sad|sorrow|melanchol|longing|lonely/, .93, .93], [/cold|icy|flat|emotionless|low, warning/, .96, .97], [/hesita|stammer|unsure|shy|fluster/, .95, .92], [/shiver|trembl|shaking/, 1.02, .94]];
  // Thở dài, tặc lưỡi, hừ: Cartesia không có tiếng riêng nên mượn tiếng cảm thán của từng thứ tiếng
  const CT_SND = [[/^sighing/, { zh: '唉……', ja: 'はぁ……', ko: '하아…… ', vi: 'Haizz… ', en: 'Haah… ', ru: 'Эх… ', fr: 'Pff… ', de: 'Hach… ' }], [/^huffing/, { zh: '哼，', ja: 'ふん、', ko: '흥, ', vi: 'Hừ, ', en: 'Hmph, ', ru: 'Хм, ', fr: 'Hmpf, ', de: 'Hmpf, ' }], [/^clicking tongue/, { zh: '啧，', ja: 'ちっ、', ko: '쯧, ', vi: 'Chậc, ', en: 'Tsk, ', ru: 'Тц, ', fr: 'Tss, ', de: 'Tss, ' }], [/^gasping/, { zh: '啊……', ja: 'あっ……', ko: '아…… ', vi: 'A… ', en: 'Ah… ', ru: 'Ах… ', fr: 'Ah… ', de: 'Ah… ' }], [/^sobbing|^sniffling/, { zh: '呜……', ja: 'うっ……', ko: '흑…… ', vi: 'Hức… ', en: 'Uh… ', ru: 'Ох… ', fr: 'Oh… ', de: 'Oh… ' }], [/^chuckling/, { zh: '呵，', ja: 'ふふっ、', ko: '후후, ', vi: 'Hì, ', en: 'Heh, ', ru: 'Хе, ', fr: 'Héhé, ', de: 'Hehe, ' }], [/^yawning/, { zh: '哈啊……', ja: 'ふあぁ……', ko: '하암…… ', vi: 'Oáp… ', en: 'Haaah… ', ru: 'А-а… ', fr: 'Aaah… ', de: 'Uaah… ' }], [/^clear throat/, { zh: '咳，', ja: 'こほん、', ko: '크흠, ', vi: 'E hèm, ', en: 'Ahem, ', ru: 'Кхм, ', fr: 'Hum, ', de: 'Ähem, ' }], [/^groaning/, { zh: '唔……', ja: 'うぅ……', ko: '으…… ', vi: 'Ưm… ', en: 'Ugh… ', ru: 'Ох… ', fr: 'Oh… ', de: 'Oh… ' }], [/^sharp hiss/, { zh: '嘶……', ja: 'いっ……', ko: '씁…… ', vi: 'Xít… ', en: 'Ss… ', ru: 'Сс… ', fr: 'Sss… ', de: 'Sss… ' }]];
  const CT_AH = /^[\s"“「『]*(?:唉|哎|哼|啧|啊|呜|呵|哈|咳|唔|嘶|嗯|はぁ|ふん|ちっ|あ[っぁ]|うっ|ふふ|ふあ|うぅ|えへ|하아|흥|쯧|아[…,\s]|흑|후후|하암|크흠|으[…,\s]|haizz|hừ|chậc|a[…,\s]|hức|hì|oáp|e hèm|ưm|haah|hmph|tsk|ah|heh|ahem|ugh|эх|хм|тц|ах|pff|hum|(?:h?ach|hmpf|tss|hehe|oh|uaah|tja)(?!\p{L}))/iu;
  const CT_RX = CT_FEEL.map(([e, x]) => [e, new RegExp('(?<![a-z])(?:' + x.source + ')', 'i')]), ctBare = c => CT_RX.find(x => x[1].test(c))?.[0] || '';
  /* Mỗi tính cách có câu dặn riêng cho giận, buồn, yêu, ghen... Cảm xúc phải ở đúng nhóm đó, tính cách chỉ đổi cách thể hiện */
  const CT_FAM = { anger: ['angry', 'mad', 'outraged', 'frustrated', 'agitated', 'contempt', 'sarcastic', 'tired'], sad: ['sad', 'hurt', 'dejected', 'melancholic', 'disappointed', 'rejected', 'resigned', 'wistful', 'insecure', 'tired'], love: ['affectionate', 'flirtatious', 'sympathetic', 'grateful', 'happy', 'wistful', 'insecure', 'tired'], shy: ['hesitant', 'insecure', 'confused', 'surprised'], joy: ['happy', 'excited', 'enthusiastic', 'elated', 'proud', 'content', 'amazed', 'surprised', 'affectionate', 'tired'], fear: ['anxious', 'scared', 'panicked', 'alarmed', 'insecure', 'mysterious'], jeal: ['envious'] };
  let ctOwn = null; const ctMood = c => { if (!ctOwn) { ctOwn = []; for (const t of Object.values(TYPE)) for (const [k, x] of Object.entries(t[2])) if (CT_FAM[k]) ctOwn.push([x.toLowerCase(), k]); } const e = ctBare(c), k = ctOwn.find(x => c.includes(x[0]))?.[1]; return k && !CT_FAM[k].includes(e) ? CT_FAM[k][0] : e; };
  // Câu chỉ có tiếng động, không có lời dặn cảm xúc
  const CT_BY = [[/^(?:sob|sniff)/, 'crying'], [/^(?:laugh|chuckl)/, 'laughing'], [/^yawn/, 'sleepy'], [/^sigh/, 'resigned'], [/^gasp/, 'startled'], [/^swallow/, 'nervous'], [/^pant/, 'agitated, out of breath'], [/^huff/, 'scoffing'], [/^clicking/, 'annoyed'], [/^(?:groan|sharp)/, 'hurting'], [/^clear/, 'hesitant'], [/^(?:inhal|exhal)/, 'thoughtful']];
  function ctBody0(text, lang, sp = 1) {
    const cues = (text.match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1).toLowerCase()), said = cues.filter(c => (!SOUND.test(c) || /it off/.test(c)) && !/break$/.test(c)), cue = said.join(', ') || cues.map(c => CT_BY.find(x => x[0].test(c))?.[1]).find(Boolean) || '';

    if (lang === 'vi') text = sayVi(text); let laugh = 0, snd = 0, rest = 0; const feel = cfg.feel !== false;
    const t = text.replace(/\s*\[([^\]]*)\]\s*/g, (m, c, at, all) => { const e = c.toLowerCase(), after = all.slice(at + m.length); if (/^long-break$/.test(e)) return at && !rest++ ? ' <break time="500ms"/> ' : ' '; if (/^break$/.test(e)) return at ? '… ' : ' '; if (!feel) return ' '; if (/^laughing(?! it)|^giggl/.test(e) && !laugh++) return ' [laughter] '; const s = snd < 1 && !CT_AH.test(after.replace(/^(?:\s*\[[^\]]*\])+/, '')) && CT_SND.find(x => x[0].test(e))?.[1][lang]; if (s) { snd++; return ' ' + s; } return ' '; }).replace(/…\s*(?=[…,，、。.!！?？])/g, '').replace(/([…,，、])\s*…\s*/g, '$1 ').replace(/^[\s…]+(?=\S)|\s+$/g, '').replace(/ {2,}/g, ' ').replace(/([\u3040-\u30ff\u3400-\u9fff，。！？、…]) (?=[\u3040-\u30ff\u3400-\u9fff])/g, '$1');
    if (!feel) return { t, emo: '', speed: Math.round(Math.min(1.5, Math.max(.6, sp)) * 100) / 100, volume: 1 };
    let v = sp, vol = 1, n = 0; for (const [, a, b] of CT_HOW.filter(x => x[0].test(cue.replace(/(?:more hurt )?than (?:loud|angry)|too tired to be angry|no need to raise the voice|instead of rising/g, ''))).sort((x, y) => Math.abs(y[1] - 1) + Math.abs(y[2] - 1) - Math.abs(x[1] - 1) - Math.abs(x[2] - 1))) { n++; const w = n === 1 ? 1 : .5; v *= 1 + (a - 1) * w; vol *= 1 + (b - 1) * w; } if (/^extremely /.test(cue)) vol *= vol > 1 ? 1.1 : .95;
    return { t, emo: [...said].reverse().map(ctMood).find(Boolean) || ctMood(cue), speed: Math.round(Math.min(1.3, Math.max(.72, v)) * 100) / 100, volume: Math.round(Math.min(1.6, Math.max(.55, vol)) * 100) / 100 };
  }
  /* Mỗi lần gọi chỉ mang một cảm xúc: câu đổi cảm xúc giữa chừng thì tách ra, mỗi đoạn một cảm xúc */
  function ctPieces(text) {
    const parts = []; let cur = '', mood = ''; for (const x of text.split(/(\[[^\]]+\])/)) { const c = /^\[/.test(x) ? x.slice(1, -1).toLowerCase() : ''; if (c && !SOUND.test(c) && !/break$/.test(c)) { const m = ctMood(c), solid = bare(cur).replace(/[^\p{L}\p{N}]/gu, '').length > 3; if (cur && solid && m && m !== mood && parts.length < 3) { parts.push(cur); cur = ''; } mood = m || mood; } cur += x; }
    if (parts.length && bare(cur).replace(/[^\p{L}\p{N}]/gu, '').length < 2) parts[parts.length - 1] += cur; else parts.push(cur); return parts.map(x => x.trim()).filter(Boolean);
  }
  const CT_MAIN = { angry: 'angry mad outraged frustrated agitated disgusted threatened', excited: 'excited enthusiastic elated euphoric happy triumphant amazed surprised proud flirtatious', sad: 'sad hurt melancholic dejected disappointed rejected resigned wistful nostalgic apologetic guilty insecure tired', scared: 'scared panicked alarmed anxious', content: 'content affectionate sympathetic grateful trust calm peaceful serene' };
  const ctMain = e => Object.keys(CT_MAIN).find(k => CT_MAIN[k].split(' ').includes(e)) || e;
  function ctBody(text, lang, sp = 1) {
    const b = ctBody0(text, lang, sp); if (cfg.feel === false || !b.emo) return b; const k = ctMain(b.emo), push = (x, lo, hi, w) => Math.round(Math.min(hi, Math.max(lo, 1 + (x - 1) * w)) * 100) / 100;
    if (lang !== 'en') { b.emo = k; if (/angry|excited|scared/.test(k)) b.t = b.t.replace(/[。.]$/, m => (m === '。' ? '！' : '!')); else if (k === 'sad') b.t = b.t.replace(/[。.]$/, m => (m === '。' ? '……' : '...')); }
    b.speed = push(b.speed, .7, 1.35, 1.35); b.volume = push(b.volume, .55, 1.8, 1.3); return b;
  }
  const ctKey = (text, lang, id, sp) => { const b = ctBody(text, lang, sp); return ['c3', id, lang, b.t, b.emo, b.speed, b.volume].join('|'); };
  let ctOn = 0; const ctLine = [], ctSeat = () => new Promise(r => { ctLine.push(r); ctNext(); }), ctNext = () => { while (ctOn < 2 && ctLine.length) { ctOn++; ctLine.shift()(); } }, ctFree = () => { ctOn--; ctNext(); };
  function ctCall(body) {
    return new Promise((res, rej) => {
      const done = (st, buf) => {
        if (st >= 200 && st < 300 && buf && buf.byteLength > 200) return res(new Uint8Array(buf).slice().buffer);
        let code = ''; try { const e = JSON.parse(new TextDecoder().decode(buf)); code = String(e.error_code || e.title || ''); } catch {}
        if (/quota|credit/i.test(code) || st === 402) { capOut('ct'); ctRest = Date.now() + 36e5; ctWhy = CT_OUT; return rej(new FishErr(-7, CT_OUT + '.')); }
        if (st === 401 || st === 403) { ctRest = Date.now() + 3e5; ctWhy = 'Cartesia không nhận khóa này'; return rej(new FishErr(-6, ctWhy + '.')); }
        if (/voice_not_found/.test(code) || st === 404) return rej(new FishErr(-6, 'Cartesia không còn giọng này. Chọn giọng khác nhé.')); if (/language_not_supported/.test(code)) return rej(new FishErr(-6, `Giọng này không đọc được tiếng ${LANGS[body.locale || body.language] || ''}.`));
        const e = new FishErr(-6, st === 429 ? 'Cartesia đang bận, thử lại sau vài giây.' : st === 400 || st === 422 ? 'Cartesia không nhận câu này.' : st ? `Cartesia trả về lỗi ${st}.` : 'Không kết nối được với Cartesia.'); e.again = st === 429 ? .7 : !st || st >= 500 ? 1.2 : 0; e.bad = st === 400 || st === 422; rej(e);
      };
      const url = CT_API + '/tts/bytes', headers = { ...ctHead(), 'Content-Type': 'application/json' }, data = JSON.stringify(body);
      if (typeof GM_xmlhttpRequest === 'function') gmx({ method: 'POST', url, headers, data, responseType: 'arraybuffer', timeout: 25000, anonymous: true, onload: r => toBuf(r.response).then(b => done(r.status, b), () => done(0)), onerror: () => done(0), ontimeout: () => done(0) });
      else fetch(url, { method: 'POST', headers, body: data, credentials: 'omit' }).then(async r => done(r.status, await r.arrayBuffer()), () => done(0));
    });
  }
  async function ctClip(text, lang, id, sp) {
    const k = ctKey(text, lang, id, sp), hit = await getClip(k); if (hit) return hit; if (jobs.has(k)) return jobs.get(k); if (!ckey) throw new FishErr(-6, 'Chưa nối Cartesia.'); if (Date.now() < ctRest) throw new FishErr(-6, ctWhy + '.');
    const p = (async () => { await ctSeat(); try {
      const b = ctBody(text, lang, sp), body = { model_id: 'sonic-3.6', transcript: b.t, voice: { id: id.slice(3) }, locale: lang || 'zh', output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 } }, cfg1 = { ...(b.speed !== 1 ? { speed: b.speed } : {}), ...(b.volume !== 1 ? { volume: b.volume } : {}), ...(b.emo ? { emotion: b.emo } : {}) }; if (Object.keys(cfg1).length) body.generation_config = cfg1;
      if (!/[\p{L}\p{N}]/u.test(b.t)) throw new FishErr(-6, 'Câu này không có lời để đọc.');
      capStop('ct', b.t.length); for (let i = 0; ; i++) try { const a = await within(ctCall(body), 27000, 'Cartesia trả lời quá lâu.'); putClip(k, a); ctAdd([...b.t].length); capWarn('ct'); return a; } catch (e) { if (e.bad && body.generation_config) { delete body.generation_config; continue; } if (e.bad && body.locale) { body.language = body.locale; delete body.locale; continue; } if (!e.again || i > 3) throw e; await nap(e.again * 1000 * (i + 1)); }
    } finally { ctFree(); } })().finally(() => jobs.delete(k));
    jobs.set(k, p); return p;
  }
  /* Đoạn mẫu có sẵn chỉ dùng khi đúng thứ tiếng đang chọn. Giọng gốc tiếng khác thì đọc một câu ngắn bằng tiếng đang chọn, để nghe đúng cái sẽ dùng */
  async function ctSample(a, lang) {
    const k = 'cs2|' + lang + a.id, hit = await getClip(k); if (isTone(hit)) return hit;
    try { const v = ctAll?.get(a.id) || ckey && ctRow(await get(`${CT_API}/voices/${a.id.slice(3)}?expand[]=preview_file_url`, ctHead(), 'json')), u = v && v.nat === lang ? v.audio : ''; if (/^https:\/\/(?:[\w-]+\.)*cartesia\.ai\//.test(u || '')) { const b = await within(get(u, ctHead(), 'arraybuffer'), 8000); if (isTone(b)) { putClip(k, b); return b; } } } catch {}
    return ctClip(SAMPLE[lang] || SAMPLE.zh, lang, a.id);
  }
  /* Kho giọng: tải hết về một lần rồi tự xếp, không tin bộ lọc tiếng của Cartesia vì nó trả lẫn cả giọng tiếng Anh.
     nat: tiếng gốc của người thu, sp: các tiếng giọng đó nói như người bản xứ. */
  let ctAll = null, ctJob = null, ctDone = false; const ctTone = s => String(s || '').toLowerCase().split(/[-_]/)[0].replace(/^cmn$/, 'zh');
  const ctRow = v => { const ac = Array.isArray(v.accents) ? v.accents : [], nat = ctTone(ac.find(x => x.is_native)?.locale || v.language || ac[0]?.locale), sp = [...new Set([nat, ...ac.map(x => ctTone(x.locale))])].filter(Boolean); return { id: 'ct:' + v.id.toLowerCase(), name: cleanName(v.name) || 'Không tên', desc: tidy([v.tagline, v.description].filter(Boolean).join('. ')).slice(0, 160), audio: v.preview_file_url || '', g: v.gender === 'feminine' ? 'f' : v.gender === 'masculine' ? 'm' : '', nat, sp }; };
  function ctLoad(tell) {
    if (ctDone) return Promise.resolve(); if (ctJob) return ctJob; ctAll = ctAll || new Map();
    return ctJob = (async () => { let cur = ''; for (let i = 0; i < 30; i++) {
      const p = new URLSearchParams({ limit: 100 }); if (cur) p.set('starting_after', cur); p.append('expand[]', 'preview_file_url'); let x; for (let z = 0; ; z++) try { x = await get(CT_API + '/voices?' + p, ctHead(), 'json'); break; } catch (e) { if (z > 1 || [401, 403].includes(e.code)) throw e; await nap(700); }
      for (const v of x.data || []) if (/^[0-9a-f-]{36}$/i.test(v.id) && v.status !== 'archived') { const r = ctRow(v); ctAll.set(r.id, r); } tell?.(); if (!x.has_more || !x.next_page || x.next_page === cur) break; cur = x.next_page;
    } ctDone = true; })().finally(() => { ctJob = null; });
  }
  const CT_CHIP = { young: 'young|youth|teen|boy|girl|kid|child', mature: 'mature|middle.?aged|authorit|professional|seasoned', deep: 'deep|low|bass|baritone|resonant', soft: 'soft|gentle|light|airy|breath', gentle: 'gentle|kind|caring|tender|sooth|comfort', cold: 'cold|stoic|serious|stern|distant|reserved', energetic: 'energ|lively|upbeat|excit|enthus', calm: 'calm|composed|steady|relax|peace|serene', anime: 'anime|character|cartoon|animated', mysterious: 'myster|dark|noir|spooky|whisper', narration: 'narrat|story|audiobook|documentary', warm: 'warm|friendly|inviting', husky: 'husky|raspy|gravel|rough|smok', sexy: 'sexy|seduct|sultry|flirt|smooth', cute: 'cute|sweet|playful|bubbly|adorable', elegant: 'elegan|refined|polished|sophisticat|classy', cheerful: 'cheer|happy|joy|bright', confident: 'confiden|assert|bold', whisper: 'whisper|asmr|hush', villain: 'villain|evil|menac|sinister|dark', old: 'old|elder|senior|grand|aged|wise' };
  // 0: người nói gốc tiếng này, 1: giọng nhiều thứ tiếng có tiếng này, 2: giọng tiếng khác, đọc được nhưng lơ lớ
  const ctGrp = (v, lang) => (v.nat === lang ? 0 : v.sp.includes(lang) ? 1 : 2), CT_LANG = { ...LANGS, en: 'Anh', es: 'Tây Ban Nha', de: 'Đức', pt: 'Bồ Đào Nha', hi: 'Hindi', it: 'Ý', nl: 'Hà Lan', pl: 'Ba Lan', sv: 'Thụy Điển', tr: 'Thổ', th: 'Thái', id: 'Indonesia', ar: 'Ả Rập', tl: 'Philippines', ms: 'Mã Lai' };
  const RX_EMO = /emotive|emotional|expressive|dramatic|character|anime|actor|game/i, CT_EMO = /^(?:Leo|Jace|Kyle|Gavin|Maya|Tessa|Dana|Marian|Lucy|Ariana|Brandon|Cory|Alec|Dorothy)\b/, emo = v => (RX_EMO.test(v.name + ' ' + v.desc) || (/^ct:/.test(v.id) && CT_EMO.test(v.name)) ? 1 : 0);
  function ctPick(L) {
    const w = flat(L.q).split(/\s+/).filter(Boolean), tag = L.src === 'mm' && L.chip, chip = !tag && L.chip && CT_CHIP[L.chip] ? new RegExp('(?<![a-z])(?:' + CT_CHIP[L.chip] + ')', 'i') : null, own = !!w.length;
    return [...((XS[L.src] ? XS[L.src].all : ctAll)?.values() || [])].filter(v => (!v.g || !L.g || v.g === L.g) && (!tag || ` ${v.tags || ''} `.includes(` ${tag} `)) && (!chip || chip.test(v.name + ' ' + v.desc)) && w.every(x => flat(v.name + ' ' + v.desc).includes(x))).map(v => ({ ...v, grp: ctGrp(v, L.lang), from: v.nat })).sort((a, b) => a.grp - b.grp || (b.own || 0) - (a.own || 0) || (b.pre || 0) - (a.pre || 0) || emo(b) - emo(a) || (a.grp === 2 ? (b.nat === 'en') - (a.nat === 'en') || a.nat.localeCompare(b.nat) : 0));
  }
  let ctErr = '', ctBusy = false;
  async function ctJoin(k) {
    if (ctBusy) return; ctErr = ''; if (!/^sk_car_[\w-]{8,200}$/.test(k)) { ctErr = 'Khóa Cartesia bắt đầu bằng sk_car_. Chép lại rồi dán lần nữa.'; return renderSheet(); } ctBusy = true; renderSheet(); let st = 200;
    try { await get(CT_API + '/voices?limit=1', { Authorization: 'Bearer ' + k, 'Cartesia-Version': '2026-08-14' }, 'json'); } catch (e) { st = e.code || 0; } ctBusy = false;
    if (st === 401 || st === 403) { ctErr = 'Cartesia không nhận khóa này. Tạo khóa mới rồi dán lại nhé.'; return renderSheet(); } if (load('xlast_ct', '') !== k.slice(-8)) { if (load('xlast_ct', '')) save('cq', {}); save('out_ct', null); } save('xlast_ct', k.slice(-8)); ckey = k; save('ckey', k); ctRest = 0; ctAll = null; ctDone = false; renderSheet(); toast(st === 200 ? 'Đã nối với Cartesia.' : 'Đã lưu khóa. Chưa kiểm được vì mạng chậm, bạn cứ nghe thử.');
  }
  function ctView() {
    const used = ctUsed(), inp = h('input', { type: 'password', autocomplete: 'off', placeholder: 'sk_car_…', 'aria-label': 'Khóa Cartesia', disabled: ctBusy, oninput: e => { const k = e.target.value.trim(); if (/^sk_car_[\w-]{16,200}$/.test(k) || (k && e.inputType === 'insertFromPaste')) ctJoin(k); } });
    return [head('Cartesia', true),
      ckey ? list(h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('check')), h('span', { class: 'tx' }, h('b', {}, 'Đã nối'), h('span', { class: 'dim' }, 'Khóa kết thúc bằng ' + ckey.slice(-4))), h('button', { class: 't', onclick: () => { ckey = ''; save('ckey', ''); renderSheet(); } }, 'Gỡ khóa')),
        h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('chart')), h('span', { class: 'tx' }, h('b', {}, `Tháng này đã dùng khoảng ${num(used)} ký tự`), h('span', { class: 'dim' }, `Gói miễn phí có ${num(CT_FREE)} ký tự mỗi tháng. Chỉ đếm trên máy này`))))
        : h('div', { class: 'c', style: 'margin-top:0' }, h('h3', {}, 'Giọng tới gần như ngay'), h('p', { class: 'dim' }, `Miễn phí ${num(CT_FREE)} ký tự mỗi tháng, khoảng 1.000 câu tiếng Trung. Diễn đủ cảm xúc bằng cách đổi nhịp, độ to và tiếng thở dài, tặc lưỡi. Đậm hay nhạt tùy giọng bạn chọn.`)),
      ...(ckey ? capRow('ct') : []), ckey && Date.now() < ctRest && !capHit('ct') && h('p', { class: 'err', role: 'status' }, ctWhy + '. Trong lúc đó tool đọc bằng giọng của máy.'), ckey && Date.now() < ctRest && !capHit('ct') && h('button', { class: 'b w', onclick: () => { ctRest = 0; renderSheet(); } }, 'Thử lại ngay'),
      !ckey && h('p', { class: 'note' }, 'Đăng ký xong thì quay lại đây bấm nút thứ hai để tới thẳng trang khóa. Tạo khóa rồi chép và dán vào ô dưới. Khóa chỉ nằm trong máy bạn.'), ...(ckey ? [] : keyBtns('https://play.cartesia.ai/keys', 'https://play.cartesia.ai/sign-up')), !ckey && h('div', { style: 'margin:10px 0' }, inp), ctBusy && h('p', { class: 'dim', role: 'status' }, 'Đang kiểm khóa…'), ctErr && h('p', { class: 'err', role: 'alert' }, ctErr),
      ckey && h('p', { class: 'note' }, 'Để dùng: mở nhân vật, bấm Tìm giọng, chọn mục Cartesia. Nghe thử giọng gốc đúng thứ tiếng và nghe lại câu cũ không tốn lượt. Tool không làm sẵn câu bạn chưa nghe, để khỏi hao lượt.')].filter(Boolean);
  }
  /* ---------- ElevenLabs và Inworld ----------
     Hai nguồn hiểu lời dặn viết trong ngoặc vuông như Fish, nên lời dặn của tool đi thẳng vào câu thoại, không phải quy về một cảm xúc.
     Mỗi người dùng khóa của mình. Không làm sẵn câu bạn chưa nghe, để khỏi hao lượt. */
  const LOC = { zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', en: 'en-US', ru: 'ru-RU', fr: 'fr-FR', de: 'de-DE', vi: 'vi-VN' };
  const XS = {
    el: { name: 'ElevenLabs', api: 'https://api.elevenlabs.io', max: 3, head: k => ({ 'xi-api-key': k }), okKey: k => /^(?!sk_car_)(?:sk_)?[A-Za-z0-9]{24,120}$/.test(k), hint: 'sk_…', up: 'https://elevenlabs.io/app/sign-up', keys: 'https://elevenlabs.io/app/developers/api-keys', month: true, free: 20000,
      deal: 'Miễn phí 20.000 ký tự mỗi tháng, khoảng 400 câu ngắn có lời dặn cảm xúc. Không cần thẻ.', left: 'Gói miễn phí có khoảng 20.000 ký tự mỗi tháng. Lời dặn cảm xúc cũng bị tính. Chỉ đếm trên máy này',
      how: 'Đăng ký xong thì quay lại đây bấm nút thứ hai để tới thẳng trang khóa. Tạo khóa, bật Text to Speech, Voice Generation và để Voices là Write, rồi chép ngay dòng bắt đầu bằng sk_ và dán vào ô dưới. Dòng này chỉ hiện một lần, nút chép trong danh sách khóa chỉ chép mã khóa, dán vào không được. Đừng bật VPN, họ hay khóa gói miễn phí khi thấy VPN. Khóa chỉ nằm trong máy bạn.',
      tip: 'Gói miễn phí không dùng được kho giọng cộng đồng. Muốn có giọng gốc Trung, Nhật, Hàn thì bấm Tạo giọng trong mục Tìm giọng.' },
    mm: { name: 'MiMo', api: 'https://api.xiaomimimo.com', max: 3, head: k => ({ 'api-key': k }), okKey: k => /^(?:mimo-)?sk-(?!fish-)[\w-]{16,200}$/i.test(k), hint: 'sk-…', keys: 'https://platform.xiaomimimo.com/console/api-keys', month: false,
      deal: 'Của Xiaomi, diễn theo lời dặn tự do, mạnh nhất tiếng Trung và tiếng Anh. Đang miễn phí trong thời gian giới hạn.', left: 'Đang miễn phí, Xiaomi chưa nói khi nào hết. Chỉ đếm trên máy này',
      how: 'Đăng nhập bằng tài khoản Xiaomi, dùng email hoặc Google cũng được. Đăng nhập xong sẽ vào thẳng trang khóa, tạo khóa rồi chép và dán vào ô dưới. Không cần nạp tiền. Khóa chỉ nằm trong máy bạn.',
      tip: 'MiMo có bộ lọc nội dung. Câu nào bị chặn thì tool đọc bằng giọng của máy. Câu thoại nhạy cảm nên để giọng khác, kẻo Xiaomi khóa tài khoản.' },
    iw: { name: 'Inworld', api: 'https://api.inworld.ai', max: 2, head: k => ({ Authorization: 'Basic ' + k }), okKey: k => /^[A-Za-z0-9+/_-]{24,300}={0,2}$/.test(k), hint: 'Khóa Base64', keys: 'https://platform.inworld.ai/login', month: false,
      deal: 'Hiểu lời dặn tự do giống Fish nhất. Tặng khoảng 70 phút tiếng, có vẻ chỉ một lần.', left: 'Inworld tặng khoảng 70 phút tiếng. Chỉ đếm trên máy này',
      how: 'Đăng nhập bằng Google hoặc email, chưa có tài khoản thì tự tạo luôn. Vào rồi mở mục API Keys, tạo khóa có quyền Write rồi chép dòng Base64 và dán vào ô dưới. Nếu bạn thêm thẻ vào tài khoản, dùng hết phần tặng sẽ bị trừ tiền. Khóa chỉ nằm trong máy bạn.', tip: '' },
  };
  for (const [k, X] of Object.entries(XS)) Object.assign(X, { id: k, key: load('xk_' + k, ''), rest: 0, why: '', all: null, job: null, done: false, err: '', busy: false, on: 0, line: [] });
  const keyBtns = (keys, up) => up ? [h('button', { class: 'b p w', onclick: () => W.open(up, '_blank', 'noopener') }, 'Chưa có tài khoản, đăng ký'), h('button', { class: 'b w', style: 'margin-top:8px', onclick: () => W.open(keys, '_blank', 'noopener') }, 'Có tài khoản rồi, vào lấy khóa')] : [h('button', { class: 'b p w', onclick: () => W.open(keys, '_blank', 'noopener') }, 'Đăng nhập hoặc đăng ký để lấy khóa')];
  const xOf = id => XS[String(id || '').slice(0, 2)], xUsed = X => { const q = load('xq_' + X.id, {}); return !X.month || q.m === ctMonth() ? q.c || 0 : 0; }, xAdd = (X, n) => { save('xq_' + X.id, { m: ctMonth(), c: xUsed(X) + n }); if (open && view === X.id) renderSheet(); };
  const xNext = X => { while (X.on < X.max && X.line.length) { X.on++; X.line.shift()(); } }, xSeat = X => new Promise(r => { X.line.push(r); xNext(X); });
  // Tiếng thở dài, cười, nấc: [nhận ra, thẻ của ElevenLabs, thẻ của Inworld]
  const X_SND = [[/^sigh/, 'sighs', 'sigh'], [/^chuckl/, 'chuckles', 'chuckle'], [/^laugh/, 'laughs', 'laugh'], [/^sob/, 'sobs', 'sob'], [/^sniff/, 'sniffles', 'sniffle'], [/^gasp/, 'gasps', 'gasp'], [/^pant/, 'breathing heavily', 'pant'], [/^clear throat/, 'clears throat', 'clear throat'], [/^yawn/, 'yawns', 'yawn'], [/^groan/, 'groans', 'groan'], [/^huff/, 'scoffs', 'huff'], [/^exhal/, 'exhales', 'breathe'], [/^inhal/, 'inhales deeply', 'breathe'], [/^sharp hiss/, 'inhales sharply', 'gasp'], [/^swallow/, 'swallows', 'swallow'], [/^clicking/, 'clicks tongue', 'tongue click']];
  const X_EL = [[/^whispering$/, 'whispers'], [/^shouting$/, 'shouts'], [/^speaking very softly$/, 'very softly'], [/^calling out loudly$/, 'calls out loudly'], [/^mumbling$/, 'mumbles']];
  /* ElevenLabs tính tiền cả lời dặn nên chỉ gửi hai ý đầu. Inworld nhận nguyên lời chỉ đạo dài như Fish, các lời dặn liền nhau phải gộp một vì cái sau đè cái trước */
  const xSay = c => { c = c.replace(/^whispering\b/, 'whisper').replace(/^shouting\b/, 'shout').replace(/^mumbling\b/, 'mumble'); return /^(?:say|speak|whisper|sing|shout|mumble|yell)\b/.test(c) ? c : /^(?:voice|words|breath|teeth|a|an|the|hushed whisper|low voice)\b/.test(c) ? 'speak with ' + c : 'speak ' + c; };
  function xText(text, lang, el) {
    if (lang === 'vi') text = sayVi(text); if (cfg.feel === false) return bare(text);
    text = text.replace(/\[([^\]]+)\]/g, (m, c) => (rxViet.test(c) ? tagCues(c).map(x => `[${x}]`).join(' ') : m)); 
    const out = []; let cue = [], last = '';
    const put = () => { if (!cue.length) return; const c = el ? cue.join(', ') : iwCue(cue.join(', ')).t; cue = []; if (c === last) return; if (!c) { if (last && !el) { last = ''; out.push('[reset]'); } return; } last = c; out.push(`[${el ? c : xSay(c)}]`); };
    for (const x of text.split(/(\[[^\]]+\])/)) {
      if (!/^\[/.test(x)) { if (x.trim()) { if (/[\p{L}\p{N}]/u.test(x)) put(); out.push(x.trim()); } continue; } const c = tidy(x.slice(1, -1).toLowerCase());
      if (/break$/.test(c)) { if (!el && !/^long/.test(c)) continue; if (out.some(y => !/^\[/.test(y))) out.push(el ? '……' : `<break time="${/^long/.test(c) ? 700 : 350}ms" />`); continue; } if (c === 'emphasis') continue;
      const s = SOUND.test(c) && !/it off/.test(c) && X_SND.find(y => y[0].test(c)); if (s) { put(); out.push(`[${s[el ? 1 : 2]}]`); const more = c.split(/,\s*/).slice(1).join(', '); if (more) cue.push(more); continue; }
      if (el) { for (const y of c.split(/,\s*/)) if (cue.length < 2 && !cue.includes(y) && (!cue.length || cue.join(', ').length + y.length < 44)) cue.push(X_EL.find(z => z[0].test(y))?.[1] || y.slice(0, 60)); } else cue.push(c.slice(0, 160));
    }
    return out.join(' ').replace(/ (?=[，。！？、…,.!?])/g, '').replace(/(?:…\s*){3,}/g, '…… ').trim();
  }
  /* Dấu lửng giữa câu làm Inworld nói rời từng chữ: cụm quá ngắn thì nối liền, còn lại đổi thành dấu phẩy */
  function iwFlow(t, lang) {
    const cjk = /zh|ja/.test(lang), D = /(?:…|\.{3,}|—{2,}|~+|～+)+/u, units = x => (/zh|ja|ko/.test(lang) ? (x.match(/[\p{L}\p{N}]/gu) || []).length : (x.match(/[\p{L}\p{N}]+/gu) || []).length), few = /zh|ja|ko/.test(lang) ? 2 : 3;
    return t.split(/(\[[^\]]*\])/).map(p => { if (p[0] === '[') return p; const bits = p.split(D); let out = bits[0]; for (let k = 1; k < bits.length; k++) { const b = bits[k], done = /[，。！？、,.!?;]\s*$/.test(out) || !units(out), nx = b.replace(/^[，,、\s]+/, ''); if (!units(b)) { out = out.trimEnd() + (done ? '' : cjk ? '。' : '.') + nx.replace(/^[。.]/, ''); continue; } const tail = out.split(/[，。！？、,.!?;]/).pop(); out = out.trimEnd() + (done ? (cjk ? '' : ' ') : units(tail) < few || units(nx.split(/[，。！？、,.!?;]/)[0]) < few ? (cjk ? '' : ' ') : cjk ? '，' : ', ') + nx; } return out; }).join('');
  }
  function xBody(text, lang, id, sp = 1) {
    if (/^mm:/.test(id)) return mmBody(text, lang, id, sp);
    const X = xOf(id); let t = xText(text, lang, X.id === 'el'); const cs = (text.match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1).toLowerCase()).filter(c => !SOUND.test(c) && !/break$/.test(c)), dir = X.id === 'iw' && cfg.feel !== false ? iwCue(cs.join(', ')) : null;
    if (X.id === 'iw') t = iwFlow(t, lang); if (X.id === 'el') return { url: `${X.api}/v1/text-to-speech/${id.slice(3)}?output_format=mp3_44100_128`, body: { text: t, model_id: 'eleven_v4_turbo', language_code: lang || 'zh', voice_settings: { stability: cs.length ? .28 : .42, similarity_boost: .75 } } };
    return { url: X.api + '/tts/v1/voice', body: { text: t, voiceId: id.slice(3), modelId: 'inworld-tts-2', language: LOC[lang] || LOC.zh, deliveryMode: dir?.hot ? 'BALANCED' : 'STABLE', audioConfig: { audioEncoding: 'MP3', speakingRate: Math.round(Math.min(1.45, Math.max(.8, sp * (iwSlow(cs.join(', ')) ? 1 : iwPace()))) * 100) / 100 } } };
  }
  const xKey = (text, lang, id, sp) => [X_FIX.test(id) ? 'x5' : 'x4', id, JSON.stringify(xBody(text, lang, id, sp).body)].join('|');
  function xReq(X, method, url, data, k = X.key, wait = 25000) {
    return new Promise(res => {
      const headers = { ...X.head(k), ...(data ? { 'Content-Type': 'application/json' } : {}) }, no = () => res({ st: 0, buf: new ArrayBuffer(0), hs: '' });
      if (typeof GM_xmlhttpRequest === 'function') gmx({ method, url, headers, data, responseType: 'arraybuffer', timeout: wait, anonymous: true, onload: r => toBuf(r.response).then(buf => res({ st: r.status, buf, hs: hdOf(r.responseHeaders) }), no), onerror: no, ontimeout: no });
      else fetch(url, { method, headers, body: data, credentials: 'omit' }).then(async r => res({ st: r.status, buf: await r.arrayBuffer(), hs: '' }), no);
    });
  }
  const xJson = b => { try { return JSON.parse(new TextDecoder().decode(b)); } catch { return {}; } };
  /* ---------- Lời chỉ đạo cho Inworld ----------
     Lời dặn dài kiểu Fish ("breath leaking out", "low, almost a murmur") làm giọng Inworld thều thào ở mọi câu.
     Ở đây mỗi cảm xúc có một lời dặn ngắn, rõ, đủ hơi. Chỉ thì thầm khi truyện thật sự viết là thì thầm. */
  const IW_DIR = {
    angry: ['say angrily, forceful and sharp, biting off each word', 1], mad: ['say with real anger, loud and harsh', 1], outraged: ['shout with outrage, loud and explosive', 1], frustrated: ['say with irritation, impatient and clipped', 1], agitated: ['say agitatedly, fast and on edge', 1], threatened: ['say defensively, tense and sharp', 1],
    contempt: ['say with cold contempt, cutting and precise', 0], disgusted: ['say with disgust, pushing the words away', 1], sarcastic: ['say sarcastically, exaggerated and dry', 1], ironic: ['say with dry irony', 0], envious: ['say jealously, trying to sound casual but clearly bothered', 1], skeptical: ['say with suspicion, probing', 0],
    distant: ['say coldly in a firm even tone, no warmth', 0], bored: ['say in a bored flat tone', 0], neutral: ['', 0], calm: ['say calmly in a clear steady voice', 0], confident: ['say confidently in a strong clear voice', 0], determined: ['say firmly with conviction', 0], proud: ['say proudly, a little smug', 1], triumphant: ['say triumphantly, bright and strong', 1],
    affectionate: ['say tenderly with warm affection, clear and close', 0], sympathetic: ['say with gentle concern, warm and reassuring', 0], grateful: ['say with heartfelt gratitude', 0], trust: ['say sincerely and openly', 0], flirtatious: ['say flirtatiously with a low playful smile', 1],
    happy: ['say cheerfully with a smile in the voice', 1], content: ['say contentedly, relaxed and warm', 0], excited: ['say excitedly, fast and bright', 1], enthusiastic: ['say with lively enthusiasm', 1], elated: ['say joyfully, nearly laughing', 1], euphoric: ['say with overwhelming joy', 1], amazed: ['say in amazement, voice rising', 1], surprised: ['say with sudden surprise, voice jumping up', 1], curious: ['say with curiosity, light rising tone', 0], anticipation: ['say with eager anticipation', 1],
    sad: ['say sadly, voice heavy with emotion', 0], hurt: ['say in a hurt voice, holding back tears', 0], melancholic: ['say with quiet melancholy', 0], dejected: ['say dejectedly, voice falling', 0], disappointed: ['say with deep disappointment', 0], rejected: ['say bitterly, wounded', 0], resigned: ['say with resignation, giving up', 0], wistful: ['say wistfully, longing for someone', 0], nostalgic: ['say with nostalgic warmth', 0], insecure: ['say insecurely, vulnerable but fluent', 0],
    apologetic: ['say apologetically, sincere and regretful', 0], guilty: ['say guiltily, avoiding eye contact', 0], hesitant: ['say shyly, a little flustered, fluent', 0], scared: ['say fearfully, scared and urgent', 1], panicked: ['say in panic, very fast and urgent', 1], alarmed: ['say urgently with alarm', 1], anxious: ['say anxiously, tense and hurried', 1], confused: ['say in confusion, uncertain', 0], tired: ['say tiredly, low on energy', 0], contemplative: ['say thoughtfully', 0], mysterious: ['say mysteriously, low and secretive', 0], peaceful: ['say peacefully, relaxed and clear', 0], serene: ['say serenely, relaxed and clear', 0],
  };
  const IW_HOW = [[/shout|yell|scream|roar/, 'shouting very loud'], [/calling out|loud/, 'loud'], [/through clenched teeth/, 'through clenched teeth'], [/tears|crying|sob|choked/, 'close to tears'], [/trembl|shak/, 'emotional'], [/drunk|slurr/, 'drunk and slurred'], [/sleepy|drowsy|half asleep/, 'sleepy'], [/out of breath|panting/, 'out of breath'], [/hoarse|husky/, 'husky'], [/\bfast|rush|(?<!un)hurr|tumbling/, 'fast'], [/drawing the words|drawl/, 'drawling']];
  const IW_SAY = [["contemptuous, looking down", "say with contempt, looking down on them", 1], ["careless, shrugging it off", "say carelessly, as if shrugging", 0], ["sympathetic, understanding", "say with warm understanding", 0], ["evasive, hiding something", "say evasively, as if hiding something", 0], ["provocative, daring them", "say provocatively, daring them", 1], ["flattering, ingratiating", "say flatteringly, overly sweet", 1], ["encouraging, uplifting", "say encouragingly, bright and warm", 1], ["cold, humorless laugh", "say with a cold mocking laugh in the voice", 0], ["awkward, forced smile", "say awkwardly with a forced smile", 0], ["pretending to be fine", "say with fake cheerfulness, hiding the hurt", 0], ["urgent, hurrying them", "say urgently, fast, pushing them to hurry", 1], ["flat and emotionless", "say in a flat empty tone, no emotion", 0], ["bitter, self-mocking", "say with a bitter laugh at oneself", 0], ["flirtatious, playful", "say flirtatiously with a cheeky smile", 1], ["low and threatening", "say in a low menacing tone, dangerous", 0], ["possessive, intense", "say possessively, intense and certain", 1], ["grateful, heartfelt", "say with heartfelt gratitude", 0], ["admiring, impressed", "say with open admiration, impressed", 1], ["nostalgic, far away", "say nostalgically, warm and fond", 0], ["mysterious, hinting", "say mysteriously, hinting at a secret", 0], ["passionate, burning", "say passionately, intense and emotional", 1], ["despairing, hollow", "say in despair, voice cracking", 1], ["content, satisfied", "say contentedly with a smile", 0], ["confident, assured", "say confidently in a strong clear voice", 0], ["respectful, polite", "say respectfully and politely, measured", 0], ["formal and distant", "say formally, polite but distant", 0], ["hopeful, expectant", "say hopefully, waiting for the answer", 0], ["obsessive, fixated", "say obsessively, intense and fixated", 0], ["low and seductive", "say seductively, low and smooth", 0], ["strained, in pain", "say in pain, voice strained", 1], ["stern, commanding", "say as a firm command, stern and clear", 0], ["hateful, venomous", "say with bitter hatred, spitting out the words", 1], ["reproachful, hurt", "say reproachfully, clearly hurt", 0], ["caring, attentive", "say with real care, warm and attentive", 0], ["restless, on edge", "say nervously, tense and restless", 1], ["suppressed anger", "say with barely contained anger, tense and controlled", 0], ["sincere, earnest", "say earnestly, straight from the heart", 0], ["grumbling fondly", "say in a grumbling but fond way", 0], ["manic, unhinged", "say manically, unhinged and intense", 1], ["moved, touched", "say deeply moved, voice thick with emotion", 0], ["drunk, slurred", "say drunkenly, slurring the words", 0], ["full of regret", "say with deep regret", 0], ["firm, resolute", "say firmly with conviction", 0], ["calm, composed", "say calmly in a clear steady voice", 0], ["absent-minded", "say absently, mind somewhere else", 0], ["curt, clipped", "say curtly, short and blunt", 0], ["bored, fed up", "say in a bored fed-up tone", 0], ["hurt, wounded", "say in a hurt voice, holding back tears", 0], ["lazy, languid", "say in a lazy drawl", 0], ["gentle, soft", "say gently in a warm clear voice", 0], ["impatient", "say impatiently, quick and clipped", 1], ["surprised", "say with sudden surprise, voice jumping up", 1], ["pleading", "say pleadingly, desperate and emotional", 1], ["relieved", "say with great relief, letting go of the tension", 0], ["gloating", "say gloatingly, savoring it", 1], ["annoyed", "say with annoyance, short and sharp", 1], ["pitying", "say with pity", 0]];
  // Câu tả riêng của từng tính cách: giữ nguyên ý, chỉ bỏ những chữ làm giọng hụt hơi
  let iwOwn = null; const iwChar = c => { iwOwn = iwOwn || Object.values(TYPE).flatMap(t => Object.values(t[2])).map(x => x.toLowerCase()).sort((a, b) => b.length - a.length); return iwOwn.find(x => c.includes(x)); };
  const iwClean = x => x.split(/,\s*/).filter((p, i, l) => l.length < 2 || !/breath|inaudible|whisper|murmur|unhurried|\bslow\b|slowly|linger|drawn-out|pausing/.test(p)).join(', ').replace(/almost inaudible|barely any breath/g, 'low').replace(/\bbreathy\b/g, 'dreamy').replace(/\bquietly\b/g, 'calmly').replace(/\bquiet\b/g, 'low').replace(/\bsoftly\b/g, 'gently').replace(/\bsoft\b/g, 'gentle').replace(/\bslow(?:ly)?\b,? ?/g, '').replace(/low and low/g, 'low').slice(0, 110);
  const xWhisper = c => /(?:^|[ ,])whisper|almost only breath|barely audible|afraid of being overheard/.test(c);
  const iwSlow = c => /speaking slowly|dragging|slowing down|slow and heavy|drawing the words out/.test(c), IW_PACE = { 1: 'Chậm rãi', 1.12: 'Vừa', 1.25: 'Nhanh' }, iwPace = () => (IW_PACE[cfg.iwr] ? +cfg.iwr : 1.12);
  function iwCue(c) { const x = iwCue0(c); if (x.t && !/fast|quick|hurr|urgent|panic|drawl|sleep|drunk/.test(x.t)) x.t += iwSlow(c) ? ', slowly' : ', fluent and connected, natural conversational pace'; return x; }
  function iwCue0(c) {
    const m = ctMood(c) || '', mine = iwChar(c), said = !mine && IW_SAY.find(x => c.includes(x[0])), d = mine ? ['speak in character, ' + iwClean(mine) + (/gentle|low|calm/.test(iwClean(mine)) ? ', clear voice' : ''), /(?<!than )loud|bark|fast|burst|(?<!instead of )rising|bright|panick|openly/.test(mine) ? 1 : 0] : said ? [said[1], said[2]] : /teas|mischie|poking fun/.test(c) ? ['say teasingly, amused and playful', 1] : /sulk|pout/.test(c) ? ['say sulkily, pouting and wanting to be coaxed', 0] : /coax|clingy|spoiled/.test(c) ? ['say in a sweet pleading whine, affectionate', 0] : IW_DIR[m] || ['', 0], hows = IW_HOW.filter(x => x[0].test(mine ? c.replace(mine, '') : c)).map(x => x[1]).filter(x => !d[0].includes(x.split(' ')[0])).slice(0, 2);
    if (xWhisper(c)) return { t: 'whisper in a hushed style' + (m && !['calm', 'neutral', 'mysterious', 'content'].includes(m) ? ', ' + (/^y/.test(m) ? '' : m) : ''), hot: 0 };
    const rest = !d[0] && !hows.length ? iwClean(c) : '', t = [d[0], ...hows].filter(Boolean).join(', '); if (rest) return { t: (/^\w+ing\b/.test(rest) ? 'speak ' : 'speak with ') + rest, hot: 0 }; return { t: d[0] ? t : t ? 'say ' + t : '', hot: d[1] || hows.some(x => /loud/.test(x)) ? 1 : 0 };
  }
  /* Vài câu thoại ngay trước và lời dẫn: gửi kèm cho Inworld hiểu bối cảnh, phần này không tính lượt */
  const xCtx = new Map();
  function noteCtx(l, rich) {
    if (xCtx.size > 160) xCtx.delete(xCtx.keys().next().value); const prev = l.turn ? linesOf(l.turn).slice(Math.max(0, l.i - 2), l.i).filter(x => !x.tale).map(x => x.text.slice(0, 200)) : [];
    xCtx.set(rich, { prev, nar: tidy([l.nar, l.tr && 'Nghĩa: ' + l.tr].filter(Boolean).join(' ')).slice(-420) });
  }

  /* ---------- Tạo giọng gốc bản xứ ----------
     Gói miễn phí không lấy được kho cộng đồng, nhưng cho tả một giọng mới rồi giữ lại. Giọng hoàn toàn mới, không bắt chước ai. */
  const MK_LANG = { zh: 'Mandarin Chinese with a standard Beijing broadcast accent', ja: 'Japanese with a standard Tokyo accent', ko: 'Korean with a standard Seoul accent', en: 'English with a neutral American accent', ru: 'Russian with a standard Moscow accent', fr: 'French with a standard Parisian accent', de: 'German with a standard High German accent', vi: 'Vietnamese with a northern Hanoi accent' };
  const MK_TYPE = { tsun: ['Miệng cứng lòng mềm', 'early to mid 20s', 'crisp, slightly sharp timbre', 'proud and prickly on the outside, easily flustered, caring underneath'], noble: ['Thanh nhã', 'late 20s', 'refined, silky, well-articulated timbre', 'graceful, courteous and quietly confident'], villain: ['Phản diện', 'mid 30s', 'dark, smooth, dangerous timbre', 'charming and menacing at the same time'], husky: ['Trầm khàn', 'early 30s', 'very low, husky, textured timbre', 'tired of the world yet deeply passionate'], gloomy: ['U sầu', 'mid 20s', 'mellow, melancholic timbre', 'lonely, sensitive and introspective'], lazy: ['Lười nhác', 'mid 20s', 'relaxed, warm, slightly drawling timbre', 'laid-back, teasing, never in a rush'], fierce: ['Đanh đá', 'mid 20s', 'sharp, bright, powerful timbre', 'sassy, quick-tongued and fearless'], elder: ['Lớn tuổi', 'in the 60s', 'weathered, warm, resonant timbre', 'wise, humorous and patient'], cold: ['Lạnh lùng', 'mid 20s to early 30s', 'deep, cool, magnetic timbre', 'restrained and aloof on the surface, intense underneath'], warm: ['Ấm áp', 'late 20s', 'warm, rich, rounded timbre', 'caring and tender, easy to trust'], boss: ['Chững chạc', 'mid 30s', 'low, resonant, authoritative timbre', 'composed, commanding and mature'], young: ['Thiếu niên', 'around 20 years old', 'bright, clean, youthful timbre', 'lively, honest and energetic'], sexy: ['Quyến rũ', 'late 20s', 'low, smooth, slightly husky timbre', 'teasing and seductive with a smile'], fun: ['Tinh nghịch', 'early 20s', 'light, agile, expressive timbre', 'mischievous, playful, quick to laugh'], sweet: ['Ngọt ngào', 'early 20s', 'clear, sweet, delicate timbre', 'gentle, affectionate and a little shy'], wild: ['Ngang tàng', 'mid 20s', 'rough, bold, gravelly timbre', 'hot-tempered, reckless and proud'] };
  const MK_TEXT = {
    zh: '你终于来了，我等了你整整一个晚上！你知道我有多担心吗？……算了，不说了。过来，让我好好看看你。哈，还是老样子，一点都没变。不许再一个人走了，听见没有？我是认真的！要是再有下一次，我绝对不会原谅你。别哭，我在这里，哪儿也不去。',
    ja: 'やっと来たのか。一晩中ずっと待ってたんだぞ！どれだけ心配したか、わかってるのか？……まあいい、こっちに来て、ちゃんと顔を見せて。はは、相変わらずだな。もう一人で行くなよ、聞いてる？本気で言ってるんだ！泣かないで。ここにいる、どこにも行かないから。',
    ko: '드디어 왔구나. 밤새도록 기다렸잖아! 내가 얼마나 걱정했는지 알아? ……됐어, 이리 와. 얼굴 좀 제대로 보자. 하하, 여전하네, 하나도 안 변했어. 다시는 혼자 가지 마, 알았지? 나 지금 진심이야! 울지 마. 나 여기 있어, 아무 데도 안 가.',
    en: "You're finally here. I waited for you all night! Do you have any idea how worried I was? ... Forget it. Come here, let me look at you. Ha, you haven't changed at all. Don't you ever walk off alone again, I mean it! Hey, don't cry. I'm right here.",
    ru: 'Наконец-то ты пришла. Я ждал тебя всю ночь! Ты хоть понимаешь, как я волновался? ... Ладно, забудь. Иди сюда, дай на тебя посмотреть. Ха, ты совсем не изменилась. Больше никогда не уходи одна, я серьёзно! Не плачь. Я здесь, я рядом.',
    fr: "Te voilà enfin. Je t'ai attendue toute la nuit ! Tu sais à quel point j'étais inquiet ? ... Laisse tomber. Viens là, laisse-moi te regarder. Ha, tu n'as pas changé du tout. Ne repars plus jamais seule, je suis sérieux ! Ne pleure pas. Je suis là.",
    de: "Da bist du ja endlich. Ich habe die ganze Nacht auf dich gewartet! Weißt du eigentlich, was für Sorgen ich mir gemacht habe? ... Vergiss es. Komm her, lass dich ansehen. Ha, du hast dich kein bisschen verändert. Geh nie wieder allein weg, ich meine es ernst! Hey, nicht weinen. Ich bin hier.",
    vi: 'Cuối cùng em cũng đến. Anh đợi em cả đêm rồi đấy! Em có biết anh lo thế nào không? ... Thôi, bỏ đi. Lại đây, để anh nhìn em một chút. Ha, vẫn y như cũ, chẳng thay đổi gì cả. Đừng bao giờ đi một mình nữa, anh nói thật đấy! Đừng khóc. Anh ở đây.' };
  const mkText = (X, lang) => { const t = MK_TEXT[lang] || MK_TEXT.zh; if (X.id === 'el') return t; const out = []; for (const s of sentsOf(t)) { if (out.join('').length > (/zh|ja|ko/.test(lang) ? 55 : 150)) break; out.push(s); } return out.join(''); };
  const MK_NOTE = [[/khàn/i, 'slightly husky'], [/trầm/i, 'deep and low-pitched'], [/chậm/i, 'slow pace'], [/nhanh/i, 'fast pace'], [/cao/i, 'higher pitched'], [/ấm/i, 'warm'], [/lạnh/i, 'cold'], [/dày/i, 'thick, full-bodied'], [/trong trẻo|trong veo/i, 'crystal clear'], [/non|trẻ/i, 'youthful'], [/già|lớn tuổi/i, 'older'], [/dịu|nhẹ nhàng/i, 'gentle'], [/mũi/i, 'slightly nasal']];
  const mkDesc = (m, lang, g) => { const T = MK_TYPE[m.type], who = g === 'f' ? 'female' : 'male', note = tidy(m.note || '').slice(0, 300); const en = MK_NOTE.filter(x => x[0].test(note)).map(x => x[1]).join(', '); return `${who[0].toUpperCase() + who.slice(1)} voice actor, ${T[1]}, a native speaker of ${MK_LANG[lang] || MK_LANG.zh}. ${T[2][0].toUpperCase() + T[2].slice(1)}. ${T[3][0].toUpperCase() + T[3].slice(1)}. Highly expressive performance with a wide emotional range, from tender to furious, natural conversational rhythm, full clear voice with solid breath support.${note ? ' Voice details: ' + (en ? en + '. ' : '') + '(' + note + ').' : ''} Perfect broadcast quality audio.`; };
  const MK_NEED = { el: 'Khóa ElevenLabs chưa có quyền tạo giọng. Vào trang khóa, bật Voice Generation và để Voices là Write, rồi thử lại.', iw: 'Khóa Inworld chưa có quyền ghi (Write) nên chưa tạo được giọng. Tạo khóa mới có quyền Write rồi dán lại.' };
  const mkFail = (X, r) => { const w = new TextDecoder().decode(r.buf).toLowerCase(), rs = X.rest, wy = X.why; if ([401, 403].includes(r.st) && /permission|scope|denied/.test(w)) return MK_NEED[X.id]; if (/voice_limit|limit_reached|maximum.{0,30}voice|too many.{0,20}voice/.test(w)) return `Tài khoản ${X.name} miễn phí đã hết chỗ chứa giọng tự tạo. Xóa bớt một giọng trên trang ${X.name} rồi thử lại.`; const e = xFail(X, r), m = e.message; if (e.code !== -7) { X.rest = rs; X.why = wy; } return e.bad ? `${X.name} không nhận lời tả này. Đổi kiểu giọng hoặc sửa phần ghi thêm.` : m; };
  async function mkMake(X, L) {
    const m = L.make; if (m.busy) return; const stopWhy = capHit(X.id, mkText(X, L.lang).length * 2); if (stopWhy) { m.err = stopWhy + '.'; return renderSheet(); } m.busy = 'make'; m.err = ''; m.got = []; renderSheet(); const text = mkText(X, L.lang), desc = m.desc = mkDesc(m, L.lang, L.g); if (X.id === 'mm') { await mmFree(); try { await mmMake(X, m, desc, text); } catch (e) { m.err = e.message || 'MiMo không trả về giọng nào.'; } m.busy = ''; if (open && lib === L) renderSheet(); return; } const body = X.id === 'el' ? { voice_description: desc, model_id: 'eleven_ttv_v4', text } : { designPrompt: desc, previewText: text, languageCode: LOC[L.lang] || LOC.zh, voiceDesignConfig: { numberOfSamples: 3 } };
    const url = X.api + (X.id === 'el' ? '/v1/text-to-voice/design' : '/voices/v1/voices:design'); let r = await xReq(X, 'POST', url, JSON.stringify(body), X.key, 90000); if (r.st === 422 && X.id === 'el') { body.model_id = 'eleven_ttv_v3'; r = await xReq(X, 'POST', url, JSON.stringify(body), X.key, 90000); }
    m.busy = ''; if (r.st >= 200 && r.st < 300) { const j = xJson(r.buf); m.got = (j.previews || j.previewVoices || []).map(p => { let b = null; try { b = Uint8Array.from(atob(p.audio_base_64 || p.previewAudio || ''), c => c.charCodeAt(0)).buffer; } catch {} return { id: p.generated_voice_id || p.voiceId, b }; }).filter(p => p.id && isTone(p.b)).slice(0, 3); if (m.got.length) xAdd(X, text.length * (X.id === 'el' ? 2 : 1)); else m.err = `${X.name} không trả về giọng nào. Thử lại nhé.`; } else m.err = mkFail(X, r);
    if (open && lib === L) renderSheet();
  }
  async function mkKeep(X, L, p, n) {
    const m = L.make; if (m.busy) return; m.busy = p.id; m.err = ''; stop(); renderSheet(); const name = `${MK_TYPE[m.type][0]} ${GEN[L.g].toLowerCase()} ${LANGS[L.lang]} ${n}`, plainName = flat(name), desc = m.desc.slice(0, 480); if (X.id === 'mm') { const k = mmKeep(m, L, p, name); m.busy = ''; if (typeof k === 'string') { m.err = k; return renderSheet(); } const v = { id: k.id, name, g: L.g }; X.all = new Map(mmRows().map(x => [x.id, x])); addAlt(v); L.make = null; L.items = []; renderSheet(); search(); toast(`Đã giữ ${name} và gán cho nhân vật.`); return; }
    const r = X.id === 'el' ? await xReq(X, 'POST', X.api + '/v1/text-to-voice', JSON.stringify({ voice_name: plainName, voice_description: desc, generated_voice_id: p.id, labels: { language: L.lang, gender: L.g === 'f' ? 'female' : 'male' } }), X.key, 60000) : await xReq(X, 'POST', `${X.api}/voices/v1/voices/${encodeURIComponent(p.id)}:publish`, JSON.stringify({ displayName: plainName, description: desc, languageCode: LOC[L.lang] || LOC.zh }), X.key, 60000);
    m.busy = ''; const j = xJson(r.buf), id = j.voice_id || j.voiceId || (j.voice || {}).voiceId; if (r.st >= 200 && r.st < 300 && id) {
      const v = { id: X.id + ':' + id, name, desc: 'Giọng bạn tự tạo', pv: {}, g: L.g, nat: L.lang, sp: [L.lang], own: 1 }; X.all = X.all || new Map(); X.all.set(v.id, v); putClip('xs|' + L.lang + v.id, p.b); addAlt(v); L.make = null; L.items = []; renderSheet(); search(); toast(`Đã giữ ${name} và gán cho nhân vật.`); return;
    } m.err = r.st >= 200 && r.st < 300 ? 'Đã gửi nhưng chưa nhận được mã giọng. Quay lại danh sách xem giọng mới đã có chưa.' : mkFail(X, r); if (open && lib === L) renderSheet();
  }
  function mkView(X, L) {
    const m = L.make, play = async p => { stop(); unlock(); const tk = token; setState('play'); try { await playBuf(p.b.slice(0), tk); } catch {} if (tk === token) setState('idle'); };
    return [head('Tạo giọng ' + LANGS[L.lang], true),
      h('p', { class: 'dim', style: 'margin:6px 0 12px' }, `Tả kiểu giọng, ${X.name} dựng ra giọng mới nói tiếng ${LANGS[L.lang]} như người bản xứ. Bạn nghe rồi giữ giọng ưng nhất.`),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Giọng nam hay nữ' }, ...Object.entries(GEN).map(([g, n]) => h('button', { 'aria-pressed': String(L.g === g), disabled: !!m.busy, onclick: () => { L.g = g; setGen(g); m.got = []; renderSheet(); } }, n))),
      h('div', { class: 'chips wr', role: 'group', 'aria-label': 'Kiểu giọng' }, ...Object.entries(MK_TYPE).map(([k, t]) => h('button', { 'aria-pressed': String(m.type === k), disabled: !!m.busy, onclick: () => { m.type = k; m.got = []; renderSheet(); } }, t[0]))),
      h('div', { style: 'margin:12px 0' }, h('input', { value: m.note || '', maxlength: 300, placeholder: 'Ghi thêm nếu muốn, ví dụ: hơi khàn, nói chậm', 'aria-label': 'Ghi thêm về giọng', disabled: !!m.busy, oninput: e => { m.note = e.target.value; } })),
      h('button', { class: 'b w' + (m.got.length ? '' : ' p'), disabled: !!m.busy, onclick: () => mkMake(X, L) }, m.busy === 'make' ? 'Đang dựng giọng…' : m.got.length ? 'Dựng lại giọng khác' : 'Dựng thử giọng'),
      h('p', { class: 'note' }, X.id === 'el' ? `Mỗi lần dựng tốn khoảng ${num(mkText(X, L.lang).length * 2)} ký tự trong lượt miễn phí. Tài khoản miễn phí giữ được 3 giọng.` : X.id === 'mm' ? 'Đang miễn phí. Giọng giữ lại nằm trên máy này, tối đa 20 giọng. Máy khác dùng link giọng này sẽ dựng một giọng cùng kiểu, không giống hệt.' : 'Mỗi lần dựng có thể tốn một ít trong phần tặng. Tài khoản miễn phí giữ được 5 giọng.'),
      m.err && h('p', { class: 'err', role: 'alert' }, m.err),
      ...m.got.map((p, i) => h('div', { class: 'v' }, hear('Giọng ' + (i + 1), 'Nghe giọng ' + (i + 1), () => play(p)), h('div', { class: 'i' }, h('b', {}, 'Giọng ' + (i + 1)), h('span', { class: 'dim' }, 'Bấm hình tròn để nghe')), h('button', { class: 'b s', disabled: !!m.busy, 'aria-label': 'Giữ giọng ' + (i + 1), onclick: () => mkKeep(X, L, p, i + 1) }, m.busy === p.id ? 'Đang giữ…' : 'Giữ giọng này')))].filter(Boolean);
  }
  /* ---------- MiMo TTS của Xiaomi ----------
     Hai lớp chỉ đạo: thẻ cảm xúc nằm ngay trong câu (tiếng Trung cho thoại Trung, tiếng Anh cho phần còn lại), và một đoạn dặn diễn viên gửi riêng (tính cách, cảm xúc, nhịp nói).
     Giọng tự tạo: dựng một đoạn mẫu từ lời tả rồi giữ lại trên máy, các câu sau đọc theo đúng mẫu đó để giọng không đổi. */
  const MM_VOICE = { suda: ['苏打', 'Suda', 'm', 'zh', 'Chàng trai trẻ, tươi sáng'], baihua: ['白桦', 'Bạch Hoa', 'm', 'zh', 'Nam trưởng thành, chững chạc'], bingtang: ['冰糖', 'Băng Đường', 'f', 'zh', 'Cô gái trẻ, hoạt bát'], moli: ['茉莉', 'Mạt Lị', 'f', 'zh', 'Nữ tri thức, điềm đạm'], milo: ['Milo', 'Milo', 'm', 'en', 'Chàng trai trẻ, tươi sáng'], dean: ['Dean', 'Dean', 'm', 'en', 'Nam trầm ổn, dịu dàng'], mia: ['Mia', 'Mia', 'f', 'en', 'Cô gái trẻ, hoạt bát'], chloe: ['Chloe', 'Chloe', 'f', 'en', 'Ngọt ngào, mơ màng'] };
  const MM_MOOD = { angry: '愤怒', mad: '暴怒', outraged: '怒不可遏', frustrated: '不耐烦', agitated: '焦躁', threatened: '戒备', contempt: '轻蔑', disgusted: '厌恶', sarcastic: '讽刺', ironic: '反讽', envious: '吃醋', skeptical: '怀疑', distant: '冷漠', bored: '无聊', neutral: '', calm: '平静', confident: '自信', determined: '坚定', proud: '得意', triumphant: '得胜的喜悦', affectionate: '温柔深情', sympathetic: '关切', grateful: '感激', trust: '真诚', flirtatious: '撩拨', happy: '开心', content: '满足', excited: '兴奋', enthusiastic: '热情', elated: '欣喜', euphoric: '狂喜', amazed: '惊叹', surprised: '惊讶', curious: '好奇', anticipation: '期待', sad: '悲伤', hurt: '委屈', melancholic: '忧郁', dejected: '沮丧', disappointed: '失望', rejected: '受伤', resigned: '无奈', wistful: '思念', nostalgic: '怀念', insecure: '不安', apologetic: '歉疚', guilty: '愧疚', hesitant: '害羞犹豫', scared: '恐惧', panicked: '惊慌', alarmed: '紧急', anxious: '担忧', confused: '困惑', tired: '疲惫', contemplative: '沉思', mysterious: '神秘', peaceful: '安宁', serene: '平和' };
  // Lời dặn có nghĩa riêng, không để rơi về cảm xúc chung. Xếp từ cụ thể tới chung
  const MM_SAY = [['low and threatening', '低沉威胁'], ['suppressed anger', '压抑怒火'], ['quiet icy anger', '冰冷的怒意'], ['flat and emotionless', '毫无感情'], ['absent-minded', '心不在焉'], ['cold, humorless laugh', '冷笑'], ['possessive', '占有欲强'], ['low and seductive', '低沉魅惑'], ['awkward, forced smile', '尴尬强笑'], ['pretending to be fine', '故作轻松'], ['holding back tears', '强忍泪水'], ['voice catching', '哽咽'], ['crying', '哭腔'], ['pleading', '哀求'], ['sincere, earnest', '认真诚恳'], ['bitter, self-mocking', '苦涩自嘲'], ['strained, in pain', '忍痛'], ['relieved', '如释重负'], ['moved, touched', '感动'], ['stern, commanding', '严厉命令'], ['impatient', '不耐烦'], ['sulking', '赌气撒娇'], ['coaxing and affectionate', '撒娇'], ['teasing', '调侃'], ['mocking', '嘲讽'], ['hateful', '憎恨'], ['contemptuous', '轻蔑'], ['curt, clipped', '生硬简短'], ['reproachful', '责怪又委屈'], ['grumbling fondly', '嗔怪'], ['encouraging', '鼓励'], ['caring, attentive', '关心体贴'], ['flirtatious, playful', '轻佻撩人'], ['despairing', '绝望'], ['full of regret', '惋惜懊悔'], ['restless', '坐立不安'], ['gloating', '幸灾乐祸'], ['admiring', '钦佩'], ['fragile', '脆弱'], ['annoyed', '烦躁'], ['urgent, hurrying', '急切催促'], ['careless, shrugging', '满不在乎'], ['provocative', '挑衅'], ['firm, resolute', '坚决'], ['respectful, polite', '恭敬有礼'], ['formal and distant', '客气疏离'], ['flattering', '讨好谄媚'], ['evasive', '心虚闪躲'], ['mysterious', '神秘'], ['pitying', '怜悯'], ['sympathetic, understanding', '体谅'], ['hurt, wounded', '受伤'], ['lazy, languid', '慵懒'], ['hopeful', '期盼'], ['passionate', '炽热深情'], ['manic', '癫狂'], ['obsessive', '偏执痴迷'], ['sad, wistful', '难过'], ['gentle, soft', '轻柔'], ['warm, reassuring', '温暖安抚'], ['tentative', '小心翼翼'], ['casual', '随意']];
  const MM_HOW = [[/whisper|almost only breath|barely audible/, '悄悄话', 'whispering'], [/speaking very softly|small voice|hushed/, '轻声', 'softly'], [/shout|yell|scream|roar/, '大喊', 'shouting'], [/calling out|loud(?!.*than)/, '大声', 'loudly'], [/clenched teeth/, '咬牙切齿', 'through clenched teeth'], [/hoarse|husky/, '沙哑', 'hoarse'], [/low, deep|low and deep/, '低沉', 'deep voice'], [/trembl|shak/, '声音颤抖', 'voice trembling'], [/nasal|stuffy/, '鼻音', 'nasal voice'], [/drunk|slurr/, '醉醺醺', 'drunk'], [/sleepy|drowsy|half asleep|half awake/, '困倦', 'sleepy'], [/tired|weary/, '疲惫', 'tired'], [/out of breath|short broken/, '气喘吁吁', 'out of breath'], [/mumbl/, '嘟囔', 'mumbling'], [/speaking fast|rushed|words tumbling/, '语速快', 'fast'], [/speaking slowly|stressing each/, '语速稍慢', 'a little slower'], [/smil/, '带笑', 'smiling']];
  const MM_SND = [[/^sigh/, '叹气', 'sighs'], [/^chuckl/, '轻笑', 'chuckles'], [/^laugh/, '大笑', 'laughs'], [/^sob/, '抽泣', 'sobs'], [/^sniff/, '吸鼻子', 'sniffles'], [/^gasp/, '倒吸一口气', 'gasps'], [/^pant/, '喘气', 'panting'], [/^clear throat/, '清嗓子', 'clears throat'], [/^yawn/, '打哈欠', 'yawns'], [/^groan/, '低哼', 'groans'], [/^huff/, '冷哼', 'scoffs'], [/^exhal/, '呼气', 'exhales'], [/^inhal/, '深呼吸', 'takes a deep breath'], [/^sharp hiss/, '嘶', 'hisses'], [/^swallow/, '咽口水', 'swallows'], [/^clicking/, '咂嘴', 'clicks tongue']];
  function mmTag(c, zh) {
    const m0 = ctMood(c) || '', mood = m0 === 'mysterious' && !/myster|secret/.test(c) || m0 === 'content' && /drunk|slurr/.test(c) ? '' : m0, own = iwChar(c), said = MM_SAY.find(x => c.includes(x[0])), hows = MM_HOW.filter(x => x[0].test(c)); if (zh) return [...new Set([own ? MM_MOOD[mood] : said?.[1] || MM_MOOD[mood], ...hows.map(x => x[1])].filter(Boolean))].slice(0, 3).join('，');
    return [...new Set([own ? mood : said ? said[0] : mood === 'neutral' ? '' : mood, ...hows.map(x => x[2])].filter(Boolean))].slice(0, 3).join(', ');
  }
  function mmText(text, lang) {
    if (lang === 'vi') text = sayVi(text); if (cfg.feel === false) return { t: bare(text), cues: [] }; const zh = lang === 'zh', out = [], cues = []; let last = '';
    text = text.replace(/\[([^\]]+)\]/g, (m, c) => (rxViet.test(c) ? tagCues(c).map(x => `[${x}]`).join(' ') : m)); let cue = [];
    const put = () => { if (!cue.length) return; const c = cue.join(', '); cue = []; cues.push(c); const g = mmTag(c, zh); if (g && g !== last) out.push(zh ? `（${g}）` : `(${g})`); last = g; };
    for (const x of text.split(/(\[[^\]]+\])/)) {
      if (!/^\[/.test(x)) { if (x.trim()) { if (/[\p{L}\p{N}]/u.test(x)) put(); out.push(x.trim()); } continue; } const c = tidy(x.slice(1, -1).toLowerCase());
      if (/break$/.test(c)) continue; if (c === 'emphasis') continue;
      const s = SOUND.test(c) && !/it off/.test(c) && MM_SND.find(y => y[0].test(c)); if (s) { put(); out.push(`[${s[zh ? 1 : 2]}]`); const more = c.split(/,\s*/).slice(1).join(', '); if (more) cue.push(more); continue; } cue.push(c);
    }
    // thẻ phong cách phải đứng đầu bài: đưa lên trước tiếng thở dài, tiếng cười
    const i = out.findIndex(x => /^[(（]/.test(x)); if (i > 0 && out.slice(0, i).every(x => /^\[/.test(x))) out.unshift(...out.splice(i, 1));
    return { t: iwFlow(out.join(zh ? '' : ' ').replace(/ (?=[，。！？、…,.!?])/g, ''), lang).trim(), cues };
  }
  /* ---------- Kho giọng MiMo dựng sẵn ----------
     Mỗi dòng là một lời tả: [tên (nam|nữ nếu khác), tuổi, chất giọng, tính cách và thái độ, nhịp nói, kiểu câu mẫu, nhãn lọc, tả tiếng Việt, giọng vùng, chỉ tiếng này, chỉ giới này].
     Lần đầu nghe thì MiMo dựng giọng từ lời tả, đoạn mẫu cất lại nên các câu sau luôn đúng một giọng. */
  const MM_KIT = {
    icy: ['Băng giá', 'late 20s', 'deep, cool and magnetic, resonating low in the chest', 'aloof and restrained, says little, intense underneath', 'steady and unhurried', 'cold', 'cold deep', 'Lạnh, ít lời, bên trong dữ dội'],
    ceo: ['Tổng tài|Nữ tổng tài', 'early 30s', 'low, full and authoritative, every word lands with weight', 'dominant and possessive, used to being obeyed, rarely explains', 'measured and firm', 'cold', 'boss cold deep mature', 'Bá đạo, chiếm hữu, quen ra lệnh'],
    tsun: ['Miệng cứng lòng mềm', 'early 20s', 'crisp and slightly sharp, voice jumps up when flustered', 'proud and prickly, denies every feeling, secretly caring', 'quick, clipped, sometimes stumbling', 'fun', 'fierce fun young', 'Hay chối, dễ ngượng, quan tâm ngầm'],
    yan: ['Chiếm hữu bệnh hoạn', 'mid 20s', 'soft and silky, close and intimate with a cold edge', 'obsessively devoted, sweet on the surface, frightening when jealous', 'slow and coaxing, suddenly tense', 'dark', 'dark soft sweet', 'Ngọt ngào nhưng ghen tới đáng sợ'],
    pup: ['Cún con|Em gái mè nheo', 'around 20 years old', 'bright and warm, a little breathless with excitement', 'clingy, loyal, wears every feeling openly', 'lively, tumbling forward', 'fun', 'warm fun young sweet', 'Quấn người, vui buồn lộ hết'],
    wolf: ['Sói con|Mèo hoang', 'early 20s', 'youthful but low, with a rough growl at the edges', 'bold, provocative, never backs down, hungry for attention', 'quick with sudden pauses', 'fierce', 'fierce sexy young husky', 'Trẻ, táo bạo, thích khiêu khích'],
    gentle: ['Dịu dàng', 'late 20s', 'warm, round and velvety, gentle breath at the end of phrases', 'patient and tender, always notices how others feel', 'slow and soothing', 'warm', 'warm soft', 'Kiên nhẫn, để ý từng chút'],
    sun: ['Nắng ấm', 'early 20s', 'bright, open and clear, a smile you can hear', 'optimistic, generous, encourages everyone', 'lively and even', 'fun', 'warm fun clear young', 'Lạc quan, giọng như đang cười'],
    bigbro: ['Anh trai nhà bên|Chị gái nhà bên', 'late 20s', 'relaxed, warm mid-range voice, grounded and friendly', 'dependable, teasing in a caring way, a little bossy', 'easy and conversational', 'warm', 'warm mature', 'Đáng tin, trêu nhẹ, hay lo'],
    mum: ['Người cha hiền|Người mẹ hiền', 'mid 40s', 'soft, warm and slightly worn, full of tenderness', 'nurturing, worries easily, forgives quickly', 'gentle and unhurried', 'warm', 'warm mature soft', 'Ân cần, hay lo, dễ tha thứ'],
    strict: ['Nghiêm khắc', 'mid 40s', 'dry, firm and precise, with a hard edge', 'demanding and disciplined, hides concern behind rules', 'clipped and exact', 'cold', 'cold boss mature', 'Kỷ luật, khó tính, thương ngầm'],
    villain: ['Phản diện', 'mid 30s', 'dark, smooth and dangerous, almost purring', 'charming and cruel, enjoys being in control', 'slow and deliberate', 'dark', 'dark deep mature sexy', 'Duyên dáng mà tàn nhẫn'],
    mad: ['Điên loạn', 'late 20s', 'thin and sharp, pitch swinging from whisper-low to shrill', 'unhinged, laughs at the wrong moments, unpredictable', 'erratic, now rushing, now dragging', 'dark', 'dark fierce', 'Cười sai lúc, khó đoán'],
    snake: ['Thâm hiểm', 'late 30s', 'smooth and oily, soft with a hidden sting', 'polite, scheming, insults wrapped in courtesy', 'unhurried, savoring each word', 'dark', 'dark noble mature', 'Lễ phép, mưu mô, lời nào cũng có gai'],
    killer: ['Sát thủ', 'early 30s', 'low, flat and dry, hardly any vibration', 'emotionally numb, efficient, rarely moved but deeply loyal', 'short phrases, long silences', 'cold', 'cold dark deep', 'Vô cảm, gọn lời, trung thành'],
    mafia: ['Trùm xã hội đen|Bà trùm', 'early 40s', 'thick and gravelly, heavy smoke in the throat', 'commanding, calm when furious, protective of their own', 'slow and heavy', 'dark', 'boss dark husky mature deep', 'Càng giận càng bình thản'],
    rogue: ['Ngang tàng', 'mid 20s', 'rough, bold and gravelly', 'hot-tempered, reckless and proud, soft only for one person', 'fast and punchy', 'fierce', 'fierce husky young', 'Nóng tính, liều, chỉ mềm với một người'],
    fierce: ['Đanh đá', 'mid 20s', 'sharp, bright and powerful, projecting forward', 'sassy, quick-tongued and fearless', 'rapid like firecrackers', 'fierce', 'fierce clear', 'Lanh miệng, không sợ ai'],
    snark: ['Độc miệng', 'late 20s', 'dry mid-range voice with a lazy curl at the end of lines', 'sarcastic, sharp observer, affection disguised as insults', 'dry timing with well-placed pauses', 'fierce', 'fierce cold', 'Mỉa mai, thương bằng cách chê'],
    flirt: ['Lả lơi', 'late 20s', 'low, smooth and honeyed with a slight rasp', 'teasing, confident, always half smiling', 'lingering, playful', 'sexy', 'sexy fun', 'Trêu ghẹo, tự tin, cười nửa miệng'],
    siren: ['Mị hoặc', 'early 30s', 'husky and warm, breath wrapped around every word', 'sensual, knowing, takes time to answer', 'slow and languid', 'sexy', 'sexy husky mature', 'Gợi cảm, chậm rãi, như nhìn thấu'],
    lazy: ['Lười nhác', 'mid 20s', 'loose and warm, words slightly slurred together', 'laid-back, unbothered, sharper than they let on', 'relaxed, trailing off', 'fun', 'lazy warm', 'Thong thả, tưởng lơ mà tinh'],
    sleepy: ['Ngái ngủ', 'early 20s', 'soft, thick and drowsy with a little nasal tone', 'dreamy, clingy when tired, easily distracted', 'slow, sinking at the end of phrases', 'warm', 'lazy soft sweet', 'Mơ màng, mềm giọng, dính người'],
    shy: ['Nhút nhát', 'around 20 years old', 'light and small, voice held back in the throat', 'timid, apologetic, brave when it matters', 'hesitant with little restarts', 'shy', 'shy soft young', 'Hay ngập ngừng, lúc cần thì gan'],
    sweet: ['Ngọt ngào', 'early 20s', 'clear, sweet and delicate', 'affectionate, a little spoiled, quick to pout', 'light and bouncy', 'fun', 'sweet clear young', 'Đáng yêu, hay làm nũng'],
    pure: ['Trong trẻo', 'around 20 years old', 'crystal clear and airy, no roughness at all', 'innocent, sincere, asks honest questions', 'gentle and even', 'warm', 'clear soft young', 'Chân thật, giọng trong veo'],
    prank: ['Tinh nghịch', 'early 20s', 'light, agile and expressive, pitch dancing up and down', 'mischievous, playful, quick to laugh', 'fast with sudden giggly breaks', 'fun', 'fun young', 'Bày trò, dễ cười'],
    chatter: ['Lắm lời', 'early 20s', 'bright and springy, always on the edge of a laugh', 'curious, dramatic, cannot keep a secret', 'very fast, one thought chasing another', 'fun', 'fun clear young', 'Tò mò, nói liên hồi'],
    clumsy: ['Ngốc đáng yêu', 'early 20s', 'round and warm with an earnest wobble', 'slow on the uptake, sincere, tries too hard', 'uneven, stopping to think', 'shy', 'fun shy warm', 'Chậm hiểu, thật lòng, hậu đậu'],
    gloomy: ['U sầu', 'mid 20s', 'mellow and shaded, fading at the end of lines', 'lonely, sensitive and introspective', 'slow, with thoughtful pauses', 'sad', 'sad soft', 'Cô đơn, nhạy cảm, hay nghĩ'],
    broken: ['Vỡ vụn', 'late 20s', 'thin and strained, close to cracking', 'wounded, distrustful, longs to be held', 'unsteady, breaking between phrases', 'sad', 'sad husky', 'Tổn thương, khó tin ai'],
    weary: ['Mệt đời', 'late 30s', 'low, husky and textured, tired but warm', 'world-weary, wry humor, quietly passionate', 'slow and heavy', 'sad', 'sad husky deep mature', 'Từng trải, cười nhạt, còn nặng tình'],
    frail: ['Yếu ớt', 'mid 20s', 'pale and light with careful, shallow breath', 'fragile in body, stubborn in spirit, smiles through pain', 'slow with small rests', 'sad', 'sad soft noble', 'Người yếu mà bướng, cười qua cơn đau'],
    mist: ['Bí ẩn', 'early 30s', 'hushed and smooth, hovering between tones', 'enigmatic, answers with questions, always knows more', 'slow and even with loaded pauses', 'dark', 'dark soft', 'Nói nửa chừng, luôn biết nhiều hơn'],
    robot: ['Vô cảm như máy', 'mid 20s', 'clean, level and precise, almost no inflection', 'logical, literal, slowly learning to feel', 'perfectly regular', 'cold', 'cold clear', 'Đều đều, lý trí, đang học cảm xúc'],
    noble: ['Quý tộc', 'late 20s', 'refined and silky with crisp articulation', 'graceful, courteous, quietly superior', 'poised and flowing', 'noble', 'noble', 'Lịch thiệp, kiêu ngầm'],
    prince: ['Hoàng tử|Công chúa', 'early 20s', 'clear, bright and elegant', 'proud, sheltered, warm once trust is won', 'graceful with a light lift', 'noble', 'noble clear young', 'Kiêu, được nuông chiều, tốt bụng'],
    scholar: ['Học giả', 'mid 30s', 'calm, clean and slightly dry', 'thoughtful, precise, lights up when explaining', 'even, stressing key words', 'noble', 'noble mature job', 'Điềm tĩnh, nói đâu ra đó'],
    king: ['Đế vương|Nữ đế', 'late 30s', 'deep and vast, resonating through the chest', 'imperious, solitary, one word decides everything', 'slow and absolute', 'royal', 'boss deep mature retro', 'Uy nghiêm, cô độc, một lời là định'],
    general: ['Tướng quân|Nữ tướng', 'mid 30s', 'strong, rough and carrying, built to cross a battlefield', 'resolute, blunt, honorable, awkward with tenderness', 'firm and driving', 'royal', 'boss husky fierce retro mature', 'Thẳng, trọng nghĩa, vụng về chuyện tình'],
    knight: ['Kiếm khách|Nữ hiệp', 'mid 20s', 'clear and cool like metal, light on breath', 'free-spirited, righteous, hides sorrow behind a smile', 'brisk and clean', 'royal', 'clear cold retro young', 'Phóng khoáng, nghĩa hiệp'],
    immortal: ['Thần tiên', 'ageless, sounding about 30', 'ethereal, pure and distant', 'detached from the world, compassionate, faintly melancholy', 'floating and slow', 'royal', 'noble cold clear retro', 'Thoát tục, thương người, hơi buồn'],
    fox: ['Yêu hồ', 'mid 20s', 'silky and curling, a laugh hidden in the throat', 'seductive, cunning, ancient and bored', 'winding and playful', 'sexy', 'sexy dark fun retro', 'Ranh mãnh, quyến rũ, sống lâu tới chán'],
    demon: ['Ma tôn|Ma nữ', 'mid 30s', 'very low and smoldering, rasp like embers', 'arrogant, violent, devoted to a single person', 'heavy with sudden bursts', 'dark', 'dark deep husky boss retro', 'Cuồng ngạo, chỉ si tình một người'],
    eunuch: ['Tổng quản|Nữ quan', 'late 40s', 'thin, high-placed and carefully polished', 'flattering, observant, never says what they mean', 'smooth and mincing', 'royal', 'noble mature retro dark', 'Khéo lời, dò ý, không nói thẳng'],
    servant: ['Quản gia|Hầu gái trưởng', 'mid 50s', 'steady, low and polished', 'impeccably polite, loyal, dry wit under the manners', 'measured', 'noble', 'noble mature job', 'Chỉn chu, trung thành, hóm ngầm'],
    doctor: ['Bác sĩ', 'mid 30s', 'calm, clean and reassuring', 'composed, honest, softens when someone is afraid', 'clear and steady', 'warm', 'job warm mature', 'Bình tĩnh, trấn an người khác'],
    teacher: ['Thầy giáo|Cô giáo', 'early 30s', 'warm, clear and well projected', 'patient with a strict streak, proud of others', 'clear, stressing key points', 'warm', 'job warm mature', 'Kiên nhẫn, đôi lúc nghiêm'],
    cop: ['Cảnh sát', 'mid 30s', 'solid, low and slightly rough', 'alert, blunt, principled, tired of excuses', 'short and direct', 'fierce', 'job fierce mature husky', 'Thẳng, cảnh giác, có nguyên tắc'],
    soldier: ['Quân nhân', 'late 20s', 'firm and clean, strong support from the belly', 'disciplined, loyal, few words about feelings', 'crisp', 'cold', 'job boss clear', 'Kỷ luật, trung thành, ít nói tình cảm'],
    idol: ['Ca sĩ thần tượng', 'early 20s', 'polished, bright and slightly breathy', 'charming on stage, playful and insecure off it', 'melodic and light', 'fun', 'job sweet clear young', 'Cuốn hút, ngoài sân khấu thì hay tự ti'],
    singer: ['Nghệ sĩ jazz', 'early 40s', 'smoky, rich and rounded, dark honey', 'worldly, romantic, amused by everything', 'swaying behind the beat', 'sexy', 'job sexy husky mature deep', 'Khói thuốc, lãng mạn, từng trải'],
    dj: ['Radio đêm khuya', 'mid 30s', 'close, low and velvety, almost touching the microphone', 'intimate, comforting, a good listener', 'slow with soft pauses', 'warm', 'job soft deep warm', 'Trầm, sát tai, biết lắng nghe'],
    narrator: ['Người kể chuyện', 'mid 40s', 'rich, clear and flexible', 'immersive, empathetic, paints scenes with tone', 'flowing with dramatic pauses', 'noble', 'job deep mature', 'Dẫn chuyện cuốn, đổi giọng linh hoạt'],
    host: ['Người dẫn chương trình', 'early 30s', 'bright, forward and polished', 'quick-witted, energetic, works the crowd', 'fast and rhythmic', 'fun', 'job fun clear', 'Hoạt ngôn, giữ nhịp tốt'],
    gamer: ['Game thủ', 'early 20s', 'youthful, slightly nasal and loose', 'competitive, foul-mouthed when losing, loyal friend', 'bursts of speed', 'fierce', 'job young fun fierce', 'Hiếu thắng, thua là càu nhàu'],
    student: ['Đàn anh đại học|Đàn chị đại học', 'early 20s', 'clean, fresh and easy', 'cool, considerate, a bit hard to read', 'natural and light', 'warm', 'young clear', 'Sạch giọng, chu đáo, khó đoán'],
    uncle: ['Chú già dặn|Quý bà', 'late 40s', 'mellow, deep and full-bodied', 'worldly, humorous, quietly protective', 'unhurried', 'sexy', 'mature deep warm', 'Trải đời, hóm, che chở'],
    street: ['Dân chợ búa', 'mid 40s', 'loud, coarse and chesty', 'nosy, generous, always haggling', 'fast and rolling', 'fierce', 'fierce mature husky fun', 'Ồn ào, nhiều chuyện, tốt bụng'],
    elder: ['Ông lão thông thái|Bà lão hiền', 'in the 70s', 'weathered, warm and resonant with a slight tremble', 'wise, humorous and patient', 'slow with long breaths', 'old', 'old warm', 'Hiền, hóm hỉnh, nhiều chuyện đời'],
    grump: ['Ông lão khó tính|Bà lão khó tính', 'in the late 60s', 'creaky, dry and forceful', 'grumbling, stubborn, soft-hearted in secret', 'jerky, with huffs', 'old', 'old fierce husky', 'Càu nhàu, bướng, thương ngầm'],
    witch: ['Pháp sư già|Phù thủy già', 'in the 70s', 'cracked and whispery, crackling like dry leaves', 'eerie, cunning, amused by mortals', 'slow with sudden snaps', 'old', 'old dark husky', 'Rùng rợn, tinh quái'],
    androg: ['Phi giới tính', 'mid 20s', 'androgynous mid-range voice, smooth and cool', 'free, stylish, gently ironic', 'relaxed and flowing', 'noble', 'noble soft', 'Giọng trung tính, mềm, phóng khoáng'],
    husk: ['Khàn nam tính|Khàn cá tính', 'early 30s', 'heavily husky, sandpaper over velvet', 'direct, physical, says things once', 'steady, low energy, high tension', 'sexy', 'husky deep sexy', 'Khàn đậm, thẳng, ít vòng vo'],
    bass: ['Siêu trầm|Nữ trầm', 'late 30s', 'extremely low, thick and vibrating', 'calm like a mountain, immovable, gentle hands', 'very steady', 'cold', 'deep mature boss', 'Trầm nhất kho, vững như núi'],
    cry: ['Mau nước mắt', 'early 20s', 'tender and wet, always a breath away from tears', 'sensitive, easily moved, clings to kindness', 'halting, swallowing words', 'sad', 'sad shy soft young', 'Dễ khóc, dễ cảm động'],
    ex: ['Người cũ', 'late 20s', 'warm but restrained, words carefully chosen', 'full of regret, polite distance over lingering love', 'slow, almost saying more', 'sad', 'sad warm', 'Còn thương mà giữ khoảng cách'],
    nerd: ['Mọt sách', 'early 20s', 'light, dry and a little nasal', 'awkward, brilliant, avoids eye contact, rambles on favorite topics', 'hesitant, then suddenly fast', 'shy', 'shy job young', 'Vụng giao tiếp, giỏi, nói say sưa khi trúng ý'],
    bore: ['Thờ ơ', 'mid 20s', 'flat, soft-edged and cool', 'indifferent, sighs a lot, quietly attentive', 'slow, minimal effort', 'cold', 'lazy cold', 'Hờ hững, hay thở dài, vẫn để tâm'],
    jeal: ['Hay ghen', 'mid 20s', 'tight and warm, tension just under the surface', 'jealous, sulky, needs reassurance', 'clipped when upset, melting when comforted', 'fierce', 'fierce sweet young', 'Giận dỗi, cần dỗ dành'],
    tame: ['Lạnh ngoài, mềm với một người', 'late 20s', 'low and even, softening at the end of phrases', 'distant with everyone, unexpectedly gentle with one person', 'calm, lowering when tender', 'warm', 'cold warm deep', 'Xa cách với đời, riêng bạn thì dịu'],
    tw: ['Giọng Đài Loan', 'mid 20s', 'soft, light and slightly nasal', 'warm, playful, a little coy', 'gentle with lingering endings', 'warm', 'acc soft sweet', 'Phổ thông kiểu Đài Loan, mềm', 'Taiwanese Mandarin accent', 'zh'],
    ne: ['Giọng Đông Bắc', 'mid 30s', 'broad, open and hearty', 'humorous, straightforward, big-hearted', 'bouncy with strong stress', 'fun', 'acc fun mature', 'Hào sảng, hài hước', 'northeastern Chinese accent', 'zh'],
    sc: ['Giọng Tứ Xuyên', 'late 20s', 'springy, bright and spicy', 'hot-blooded, teasing, easygoing', 'lilting', 'fierce', 'acc fierce fun', 'Cay, lanh, vui', 'Sichuan accent', 'zh'],
    gd: ['Giọng Quảng Đông', 'early 30s', 'smooth, relaxed and slightly husky', 'suave, streetwise, old film charm', 'loose and rhythmic', 'sexy', 'acc sexy mature', 'Phong trần kiểu phim Hồng Kông', 'Mandarin with a Cantonese accent', 'zh'],
    bj: ['Giọng Bắc Kinh', 'early 30s', 'loose, rolling and rounded', 'witty, lazy charm, talks big', 'rolling, swallowing endings', 'fun', 'acc lazy fun', 'Cuốn lưỡi, dí dỏm', 'old Beijing accent with rolled endings', 'zh'],
    uk: ['Giọng Anh quý phái', 'early 30s', 'crisp, cool and velvety', 'polite, ironic, emotionally guarded', 'poised', 'noble', 'acc noble', 'Anh chuẩn Luân Đôn, lịch lãm', 'refined British English accent', 'en'],
    ldn: ['Giọng bụi Luân Đôn', 'late 20s', 'rough, punchy and nasal', 'cheeky, tough, fiercely loyal', 'fast and clipped', 'fierce', 'acc fierce husky', 'Bụi, lanh, chất', 'working-class London accent', 'en'],
    ie: ['Giọng Ireland', 'late 20s', 'warm, musical and lightly rasped', 'charming storyteller, quick to laugh', 'lilting', 'fun', 'acc warm fun', 'Ngân nga, duyên', 'Irish accent', 'en'],
    south: ['Giọng miền Nam nước Mỹ', 'mid 30s', 'honeyed, thick and slow', 'courteous, flirtatious, stubborn', 'drawling and relaxed', 'sexy', 'acc sexy lazy', 'Kéo dài, ngọt, lì', 'Southern American accent', 'en'],
    ru: ['Giọng Anh kiểu Nga', 'mid 30s', 'heavy, deep and hard-edged', 'blunt, stoic, surprisingly tender', 'weighty', 'cold', 'acc cold deep', 'Nặng, lạnh, thẳng', 'heavy Russian accent', 'en'],
    frx: ['Giọng Anh kiểu Pháp', 'late 20s', 'soft, airy and rounded', 'romantic, dramatic, a little arrogant', 'flowing', 'sexy', 'acc sexy soft', 'Lãng mạn, hơi kiêu', 'French accent', 'en'] };
  const MM_CHIP = { cold: 'Lạnh', warm: 'Ấm áp', sweet: 'Ngọt', fun: 'Tinh nghịch', fierce: 'Dữ, gắt', sexy: 'Quyến rũ', dark: 'Nguy hiểm', boss: 'Quyền lực', noble: 'Thanh lịch', sad: 'U buồn', shy: 'Nhút nhát', lazy: 'Lười nhác', deep: 'Trầm', husky: 'Khàn', soft: 'Mềm, nhẹ', clear: 'Trong, sáng', young: 'Trẻ', mature: 'Trưởng thành', old: 'Lớn tuổi', retro: 'Cổ trang', job: 'Nghề nghiệp', acc: 'Giọng vùng' };
  const MM_PRE = { suda: 'fun young clear', baihua: 'mature deep noble', bingtang: 'fun young sweet', moli: 'noble mature', milo: 'fun young clear', dean: 'warm deep mature', mia: 'fun young clear', chloe: 'sweet soft' };
  // Câu mẫu hợp với tông giọng, vì giọng dựng ra bám theo cả câu nó đọc
  const MM_TRY = {
    cold: ['你来晚了。坐下，别让我说第二遍。……手怎么这么凉？拿着，穿上。我不是关心你，只是不想你明天又生病。听懂了吗？', "You're late. Sit down, I won't say it twice. ... Why are your hands so cold? Here, put this on. I'm not worried about you. I just don't want you getting sick again."],
    dark: ['呵，你以为你逃得掉吗？这扇门，从来就不是为你开的。别怕，过来。你看，只要你乖乖听话，我什么都可以给你。可你要是敢骗我……你知道后果。', "Did you really think you could walk away? That door was never open for you. Don't be afraid, come here. Be good, and I'll give you anything. But if you lie to me... you know what happens."],
    warm: ['回来啦？外面冷不冷？先喝口热水，慢慢说，不着急。今天是不是受委屈了？没关系，有我在呢。来，靠一会儿，什么都不用想。', "You're back. Was it cold outside? Drink something warm first, there's no rush. You had a rough day, didn't you? It's all right, I'm here. Come on, rest for a while."],
    fun: ['哈哈，你刚才那个表情太好笑了！诶诶，别生气嘛，我错了还不行吗？走走走，我请你吃好吃的！不过说好了，输的人要答应赢的人一件事哦！', "Haha, you should have seen your face! Hey, hey, don't be mad, I'm sorry, okay? Come on, dinner's on me! But remember, whoever loses has to grant the winner one wish!"],
    fierce: ['你给我站住！谁准你走的？我话还没说完呢！每次都是这样，一有事就自己扛，你当我是什么人？……行了，别哭了，我又没真骂你。', "Stop right there! Who said you could leave? I'm not finished! It's always like this, you carry everything by yourself. What am I to you? ... All right, don't cry. I didn't mean it."],
    sexy: ['怎么，看我看得这么入神？我可没说你可以停。靠近一点，再近一点……嗯，这样才对。你的心跳好快啊，是因为我吗？', "What is it? You've been staring at me all evening. I never said you could stop. Come closer, a little closer... there. Your heart is beating so fast. Is that because of me?"],
    shy: ['那、那个……你现在有空吗？我不是故意打扰你的！就是，我做了点心，想给你尝尝。不好吃的话，你也别笑我，好不好？', "Um... do you have a minute? I didn't mean to bother you! It's just, I baked something, and I wanted you to try it. If it's bad, please don't laugh at me, okay?"],
    sad: ['你走以后，这间屋子就再也没有亮过灯。我以为我会习惯的。……没事，我只是有点累了。你能不能，再陪我坐一会儿？就一会儿。', "After you left, I never turned the lights on in this room again. I thought I'd get used to it. ... It's nothing, I'm only tired. Could you stay with me a little longer? Just a little."],
    noble: ['初次见面，请允许我向您问好。茶已经备好了，不知是否合您的口味？您不必客气，今晚您是我最重要的客人。哦？原来您也喜欢这首曲子。', "It's a pleasure to meet you at last. The tea is ready, I do hope it suits your taste. Please, no need for formality, tonight you are my most important guest. Oh? So you like this piece as well."],
    royal: ['你可知罪？抬起头来，看着我。这天下人人都怕我，偏偏只有你敢直视我的眼睛。罢了，起来吧。从今日起，没有我的命令，谁也不许动你。', "Raise your head and look at me. Everyone in this kingdom fears me, and yet you alone dare to meet my eyes. Enough, rise. From this day on, no one touches you without my command."],
    old: ['哎哟，孩子，你可算来看我了。坐，坐下说。我年轻的时候啊，也跟你一样倔，谁的话都不听。后来才明白，有些人错过了，就再也遇不到了。', "Ah, my child, you finally came to see me. Sit, sit down. When I was young I was just as stubborn as you, never listened to anyone. Only later did I learn that some people never come back."] };
  const isKho = id => { const q = /^mm:/.test(id || '') && mmParts(id); return !!q && q[4] === 'kho1' && !!MM_KIT[q[1]]; }, khoId = (k, g, l) => `mm:d-${k}-${g}-${l}-kho1`;
  const khoDesc = (k, lang, g) => { const T = MM_KIT[k], up = s => s[0].toUpperCase() + s.slice(1), ac = T[8] || (lang === 'en' ? 'neutral American accent' : 'standard Mandarin'); return `${g === 'f' ? 'Woman' : 'Man'}, ${T[1]}, native speaker of ${lang === 'en' ? 'English' : 'Chinese'}, ${ac}. ${up(T[2])}. ${up(T[3])}. Speaks at a normal to slightly fast everyday conversation speed, fluent and connected, never drawling. Sounds like a voice actor living the scene, emotions clearly audible.`; };
  const khoText = (k, lang) => iwFlow((MM_TRY[MM_KIT[k][5]] || MM_TRY.warm)[lang === 'en' ? 1 : 0], lang), khoWho = id => (isKho(id) ? MM_KIT[mmParts(id)[1]][3] : '');
  const khoRows = () => ['zh', 'en'].flatMap(l => ['m', 'f'].flatMap(g => Object.entries(MM_KIT).filter(([, t]) => !t[9] || t[9] === l).map(([k, t]) => ({ id: khoId(k, g, l), name: t[0].split('|')[g === 'f' ? 1 : 0] || t[0].split('|')[0], desc: t[7], tags: t[6], pv: {}, g, nat: l, sp: [l] }))));
  /* Đoạn mẫu nặng cỡ vài trăm KB: nghe thử thì cất trong kho của trình duyệt, chỉ giọng đã gán cho nhân vật mới ghi vào bộ nhớ của tool, để tool vẫn nhẹ */
  if (load('mm_v', 1) < 2) { for (const x of load('mm_kho', [])) save('mma_' + x, ''); save('mm_kho', []); save('mm_v', 2); idb('readwrite', s => s.delete(IDBKeyRange.bound('keep|mmr|', 'keep|mmr|\uffff'))); }
  const khoKey = s => 'keep|mmr2|' + s, khoUsed = id => !!draft?.alts?.some(a => a.id === id) || JSON.stringify(chats || {}).includes(id);
  function khoStay(s, u) { if (load('mma_' + s, '')) return; const old = load('mm_kho', []).filter(x => x !== s); while (old.length >= 24) { const i = old.findIndex(x => !khoUsed('mm:' + x)); if (i < 0) break; save('mma_' + old[i], ''); old.splice(i, 1); } save('mma_' + s, u); save('mm_kho', [...old, s]); }
  async function khoKeep(id) { const s = mmSlug(id), u = await (mmRefs.get(s) || idb('readonly', x => x.get(khoKey(s))).then(o => o?.u)).catch?.(() => ''); if (u) khoStay(s, u); }
  const MM_LANG = { zh: 'Mandarin Chinese', ja: 'Japanese', ko: 'Korean', en: 'English', ru: 'Russian', fr: 'French', de: 'German', vi: 'Vietnamese' };
  /* Đoạn dặn diễn viên: nhân vật, cảm xúc, nhịp. Viết như đạo diễn nói với diễn viên lồng tiếng */
  function mmGuide(cues, lang, sp, per) {
    if (cfg.feel === false) return ''; const slow = cues.some(iwSlow), d0 = tidy(stage(cues.map(c => `[${c}]`).join(' '), 'en').replace(/[\[\]]/g, ' ')), d = slow ? d0 : unDrag(d0), brisk = mmPace() * sp, pace = slow ? 'slightly unhurried, but words stay connected' : brisk > 1.14 ? 'fast and lively, like quick everyday talk' : brisk < 1.03 ? 'normal everyday conversation speed' : 'normal to slightly fast everyday conversation speed';
    return [`${lang === 'zh' ? `语速：${slow ? '稍慢，但要连贯' : brisk > 1.14 ? '较快' : brisk < 1.03 ? '正常' : '正常偏快'}，像平时说话一样自然连贯，一口气说完，不拖长音，不要一字一顿。` : ''}Pace: ${pace}. Say each sentence in one smooth breath, no stretched syllables, no gaps between words, only short pauses at punctuation.`, per && unDrag(per) && `Character: ${unDrag(per)}.`, d ? `Acting direction: ${d}. Make the emotion clearly audible, like a professional voice actor in an audio drama.` : 'Acting direction: talk like a real person in the middle of a scene, react to the meaning of the line, never read it aloud flatly.', cues.length && !cues.some(xWhisper) && 'Use a full voice, do not whisper.', `Speak ${MM_LANG[lang] || 'Mandarin Chinese'} like a native speaker. Do not add or skip any words.`].filter(Boolean).join(' ');
  }
  // tả tính cách, cảm xúc mà nhắc tới chậm, kéo dài, ngừng lâu thì MiMo đọc lê thê: bỏ riêng những vế đó
  const unDrag = t => t.split(/,\s*/).filter(x => !/slow|unhurr|drag|drawl|stretch|linger|long (?:pause|gap|quiet|silence)|pauses? between|quiet gaps|each word|every word|trailing|halting/i.test(x)).join(', ');
  const mmPace = () => (IW_PACE[cfg.mmr] ? +cfg.mmr : 1.12);
  const mmMine = () => load('mm_mine', []), mmSlug = id => id.slice(3), mmRefs = new Map();
  // d-kiểu-giới-tiếng-số: đủ để máy khác dựng lại một giọng cùng kiểu khi chưa có đoạn mẫu
  const mmParts = id => mmSlug(id).match(/^d-([a-z]+)-([mf])-([a-z]{2})-([a-z0-9]{4,12})$/);
  const mmB64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, mmMime = b => { const u = new Uint8Array(b); return u[0] === 82 && u[1] === 73 ? 'audio/wav' : 'audio/mpeg'; };
  const mmAudio = j => { try { return Uint8Array.from(atob(j.choices?.[0]?.message?.audio?.data || ''), c => c.charCodeAt(0)).buffer; } catch { return null; } };
  async function mmDesign(X, desc, text) {
    const body = { model: 'mimo-v2.5-tts-voicedesign', messages: [{ role: 'user', content: desc }, { role: 'assistant', content: text }], audio: { format: 'mp3' } }; let r = await xReq(X, 'POST', X.api + '/v1/chat/completions', JSON.stringify(body), X.key, 90000); if (r.st === 400) { body.audio.format = 'wav'; r = await xReq(X, 'POST', X.api + '/v1/chat/completions', JSON.stringify(body), X.key, 90000); }
    return { r, b: r.st >= 200 && r.st < 300 ? mmAudio(xJson(r.buf)) : null };
  }
  async function mmRef(X, id) {
    const s = mmSlug(id); if (mmRefs.has(s)) return mmRefs.get(s); const p = (async () => { const o = load('mma_' + s, ''); if (o) return o; const kho = isKho(id), had = kho && (await idb('readonly', x => x.get(khoKey(s))))?.u; if (had) { if (khoUsed(id)) khoStay(s, had); return had; } const q = mmParts(id); if (!q || (!kho && !MK_TYPE[q[1]])) throw new FishErr(-6, 'Giọng MiMo này không còn mẫu trên máy. Tạo giọng khác nhé.');
      const say = kho ? khoText(q[1], q[3]) : mkText(X, q[3]), make = () => mmDesign(X, kho ? khoDesc(q[1], q[3], q[2]) : mkDesc({ type: q[1] }, q[3], q[2]), say); let { r, b } = await make(); if (r.st === 429 || r.st >= 500) { await nap(1500); ({ r, b } = await make()); } if (!isTone(b)) throw r.st >= 200 && r.st < 300 ? new FishErr(-6, 'MiMo trả về tệp rỗng.') : xFail(X, r); const u = `data:${mmMime(b)};base64,${mmB64(b)}`; xAdd(X, say.length); if (kho) { await idb('readwrite', x => x.put({ b: null, u, t: 9e15 }, khoKey(s))); if (khoUsed(id)) khoStay(s, u); } else save('mma_' + s, u); return u; })(); mmRefs.set(s, p); for (const [x] of mmRefs) { if (mmRefs.size <= 12) break; if (x !== s) mmRefs.delete(x); } p.catch(() => mmRefs.delete(s)); return p;
  }
  function mmBody(text, lang, id, sp) {
    const X = XS.mm, { t, cues } = mmText(text, lang), pre = MM_VOICE[mmSlug(id)], body = { model: pre ? 'mimo-v2.5-tts' : 'mimo-v2.5-tts-voiceclone', messages: [{ role: 'user', content: mmGuide(cues, lang, sp, '') }, { role: 'assistant', content: t }], audio: { format: 'mp3', voice: pre ? pre[0] : 'ref:' + mmSlug(id) } };
    Object.defineProperty(body, 'text', { value: t }); return { url: X.api + '/v1/chat/completions', body, again: per => mmGuide(cues, lang, sp, per) };
  }
  /* MiMo miễn phí "trong thời gian giới hạn", không nói ngày hết. Nửa ngày một lần tool đọc bảng giá của họ: hết chữ miễn phí ở phần giọng nói thì tự ngắt */
  let mmAsk = null;
  function mmFree() {
    if (!capOn('mm') || outOf('mm') || Date.now() - load('mm_seen', 0) < 432e5) return Promise.resolve(); if (mmAsk) return mmAsk;
    return mmAsk = within(get('https://mimo.mi.com/static/docs/price/pay-as-you-go.md', {}, 'arraybuffer'), 6000).then(b => { const x = new TextDecoder().decode(b); if (!/mimo-v[\d.]+-tts/.test(x)) return; if (/free\s+for\s+a\s+limited|limited[- ]time\s+free|限时免费/i.test(x)) { save('mm_seen', Date.now()); return; } save('out_mm', { m: ctMonth(), t: Date.now() }); toast('MiMo có vẻ đã bắt đầu tính tiền giọng nói. Tool đã ngắt MiMo.', false, false, true); }).catch(() => { save('mm_seen', Date.now() - 396e5); }).finally(() => { mmAsk = null; });
  }
  const mmRows = () => [...Object.entries(MM_VOICE).map(([k, v]) => ({ id: 'mm:' + k, name: v[1] === v[0] ? v[0] : `${v[1]} (${v[0]})`, desc: 'Giọng có sẵn của MiMo. ' + v[4], tags: MM_PRE[k], pre: 1, pv: {}, g: v[2], nat: v[3], sp: [v[3]] })), ...khoRows(), ...mmMine().map(v => ({ ...v, desc: 'Giọng bạn tự tạo', pv: {}, nat: v.lang, sp: [v.lang], own: 1 }))];
  async function mmMake(X, m, desc, text) {
    const all = await Promise.all([1, 2, 3].map(() => mmDesign(X, desc, text))); m.got = all.filter(x => isTone(x.b)).map((x, i) => ({ id: 'n' + i, b: x.b })); if (!m.got.length) m.err = mkFail(X, all.find(x => x.r.st !== 200)?.r || all[0].r) || 'MiMo không trả về giọng nào. Thử lại nhé.'; else xAdd(X, text.length * m.got.length);
  }
  function mmKeep(m, L, p, name) {
    const mine = mmMine(); if (mine.length >= 20) return 'Đã giữ đủ 20 giọng MiMo. Vào mục MiMo trong Cài đặt xóa bớt một giọng.'; const s = `d-${m.type}-${L.g === 'f' ? 'f' : 'm'}-${L.lang}-${Date.now().toString(36).slice(-6)}`, u = `data:${mmMime(p.b)};base64,${mmB64(p.b)}`; save('mma_' + s, u); if (load('mma_' + s, '') !== u) return 'Máy không đủ chỗ để giữ giọng này.'; mmRefs.set(s, Promise.resolve(u)); save('mm_mine', [...mine, { id: 'mm:' + s, name, g: L.g, lang: L.lang }]); return { id: 'mm:' + s };
  }
  // Đổi lỗi của máy chủ thành câu người dùng hiểu. rest: nghỉ bao lâu trước khi thử lại
  function xFail(X, r, list) {
    const j = xJson(r.buf), d = j.detail && typeof j.detail === 'object' ? j.detail : j.error && typeof j.error === 'object' ? j.error : j, w = [d.code, d.status, d.type, d.message, typeof j.detail === 'string' ? j.detail : ''].join(' ').toLowerCase(), st = r.st, N = X.name;
    const e = (m, o = {}) => Object.assign(new FishErr(-6, m + '.'), o), rest = (m, ms, code = -6) => { X.rest = Date.now() + ms; X.why = m; return new FishErr(code, m + '.'); };
    if (!st) return e(`Không kết nối được với ${N}`, { again: 1.2 });
    if (X.id === 'mm') { if (st === 421 || /content.{0,20}(?:filter|block|risk|safety)|sensitive/.test(w)) return e('MiMo chặn câu này vì bộ lọc nội dung'); if (st === 403) return rest('MiMo từ chối khóa này, có thể do khu vực hoặc tài khoản bị hạn chế', 3e5); }
    const badKey = m => Object.assign(rest(m, 3e5), { key: true });
    if (/api_key_id_used/.test(w)) return badKey('Bạn đang dán mã khóa (Key ID), chưa phải khóa thật. Khóa ElevenLabs bắt đầu bằng sk_ và chỉ hiện một lần lúc vừa tạo, hãy tạo khóa mới rồi chép ngay lúc đó');
    if (/invalid_api_key|missing_api_key|invalid_authorization/.test(w)) return badKey(`${N} không nhận khóa này, có thể chép thiếu hoặc khóa đã bị xóa`);
    if (/unusual.activity/.test(w)) return rest('ElevenLabs tạm khóa gói miễn phí, thường do đang bật VPN', 36e5);
    if (/missing_permission|insufficient_permission/.test(w)) return rest(`Khóa ${N} thiếu quyền Text to Speech hoặc quyền xem Voices`, 3e5);
    if (/paid_plan|voice_access|feature_not_available|library voice/.test(w)) return e(`Gói miễn phí của ${N} không dùng được giọng này. Chọn giọng khác nhé`);
    if (/quota_exceeded|insufficient_credit|out of credit|billing|payment|balance|free (?:tier|limit|quota|usage)/.test(w) || st === 402) return capOut(X.id), rest(X.month ? `${N} hết lượt miễn phí tháng này` : `${N} đã hết phần miễn phí`, 36e5, -7);
    if (st === 401 || (st === 403 && !/voice/.test(w))) return badKey(`${N} không nhận khóa này`);
    if (st === 404 || /voice.{0,12}not.?found|unknown voice/.test(w)) return e(`${N} không còn giọng này. Chọn giọng khác nhé`);
    if (st === 429) return e(`${N} đang bận, thử lại sau vài giây`, { again: .7 }); if (st >= 500) return e(`${N} trả về lỗi ${st}`, { again: 1.2 });
    return e(list ? `Không tải được danh sách giọng ${N}, lỗi ${st}${d.code || d.status ? ' (' + String(d.code || d.status).slice(0, 50) + ')' : ''}` : `${N} không nhận câu này`, { bad: true });
  }
  const SEC = { zh: .27, ja: .19, ko: .23, vi: .28, en: .075, ru: .085, fr: .075, de: .08 };
  function tooLong(a, t, lang) { const said = bare(t).replace(/<[^>]*>/g, ''), n = lang === 'vi' ? (said.match(/\p{L}+/gu) || []).length : (said.match(/[\p{L}\p{N}]/gu) || []).length, snd = (t.match(/\[(?!say|speak|whisper|shout|reset)[^\]]+\]/g) || []).length + (t.match(/<break/g) || []).length, stops = (said.match(/[，。！？、,.!?;]/g) || []).length; return n >= 3 && a.byteLength / 16000 > 1.1 + n * (SEC[lang] || .27) * 1.75 + snd * 1.4 + stops * .4; }
  const X_FIX = /^(?:mm|iw):/;
  function wavMono(d, sr) {
    const b = new ArrayBuffer(44 + d.length * 2), v = new DataView(b), w = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
    for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true); return b;
  }
  async function smooth(buf, text, lang, pace = 1.12, slow = false) {
    try {
      const OC = W.OfflineAudioContext || W.webkitOfflineAudioContext; if (!OC) return buf; const au = await within(new Promise((y, n) => { const p = new OC(1, 24000, 24000).decodeAudioData(buf.slice(0), y, n); p?.catch?.(n); }), 6000), sr = au.sampleRate, d = au.getChannelData(0), f = Math.round(sr * .01), n = Math.floor(d.length / f); if (n < 40) return buf;
      const e = new Float32Array(n); let top = 0; for (let i = 0; i < n; i++) { let q = 0; for (let j = i * f; j < (i + 1) * f; j++) q += d[j] * d[j]; e[i] = Math.sqrt(q / f); if (e[i] > top) top = e[i]; } if (!top) return buf;
      const low = top * .025, stop = slow ? .55 : .34, cut = [], edge = .08; let a = -1, hush = 0;
      for (let i = 0; i <= n; i++) { if (i < n && e[i] < low) { if (a < 0) a = i; continue; } if (a < 0) continue; const len = (i - a) * .01, keep = a === 0 || i >= n ? edge : Math.min(len, stop); if (len > keep + .03) { const m = Math.round((a + i) / 2 * f), h = Math.round((len - keep) * sr / 2); cut.push(a === 0 ? [0, h * 2] : i >= n ? [Math.max(0, d.length - h * 2), d.length] : [m - h, m + h]); } if (len > .12) hush += Math.min(len, keep); a = -1; }
      let x = d; if (cut.length) { const parts = []; let p = 0; for (const [s, t] of cut) { if (s > p) parts.push(d.subarray(p, s)); p = t; } if (p < d.length) parts.push(d.subarray(p)); const all = parts.reduce((z, y) => z + y.length, 0), g = Math.round(sr * .006); x = new Float32Array(all); let o = 0; parts.forEach((y, i) => { x.set(y, o); if (i) for (let j = 0; j < g && j < y.length; j++) x[o + j] *= j / g; if (i < parts.length - 1) for (let j = 1; j <= g && j <= y.length; j++) x[o + y.length - j] *= j / g; o += y.length; }); }
      const said = bare(text).replace(/[（(\[<][^）)\]>]*[）)\]>]/g, ''), u = lang === 'vi' || lang === 'en' && !SEC.en ? (said.match(/\p{L}+/gu) || []).length : (said.match(/[\p{L}\p{N}]/gu) || []).length, snd = (text.match(/\[[^\]]+\]/g) || []).length, talk = x.length / sr - hush - snd * .7, fair = u * (SEC[lang] || .27) * .95 / (pace / 1.12), by = slow || u < 3 ? 1 : Math.min(1.35, talk / fair);
      if (by <= 1.06 && !cut.length) return buf; if (by > 1.06) x = faster(x, by, sr); return wavMono(x, sr);
    } catch { return buf; }
  }
  // Nối chồng từng mẩu 40ms, dò chỗ khớp sóng để không rè, không đổi cao độ
  function faster(x, by, sr) {
    const W0 = Math.round(sr * .04), H = W0 >> 1, S = Math.round(sr * .012), hop = H * by, out = new Float32Array(Math.ceil(x.length / by) + W0); let prev = 0, o = H, k = 1; out.set(x.subarray(0, W0)); for (; ; k++, o += H) {
      const want = Math.round(k * hop), nat = prev + H; if (want + S + W0 >= x.length || o + W0 >= out.length) break; let best = want, bs = -Infinity; for (let c = Math.max(0, want - S); c <= want + S; c += 3) { let q = 0, z = 1e-6; for (let j = 0; j < H; j += 4) { q += x[nat + j] * x[c + j]; z += x[c + j] * x[c + j]; } q /= Math.sqrt(z); if (q > bs) { bs = q; best = c; } }
      for (let j = 0; j < H; j++) { const w = j / H; out[o + j] = out[o + j] * (1 - w) + x[best + j] * w; } out.set(x.subarray(best + H, best + W0), o + H); prev = best;
    }
    // phần đuôi giữ nguyên
    const nat = prev + H, tail = x.subarray(Math.min(x.length, nat), x.length), m = Math.min(tail.length, out.length - o); out.set(tail.subarray(0, m), o); return out.subarray(0, o + m);
  }
  async function xClip(text, lang, id, sp) {
    const X = xOf(id), k = xKey(text, lang, id, sp), hit = await getClip(k); if (hit) return hit; if (jobs.has(k)) return jobs.get(k); if (mem.has(k)) return mem.get(k); if (!X.key) throw new FishErr(-6, `Chưa nối ${X.name}.`); if (Date.now() < X.rest) throw new FishErr(-6, X.why + '.');
    const p = (async () => { await xSeat(X); let need = 0, spare = null; try {
      const { url, body, again: guide } = xBody(text, lang, id, sp); if (X.id === 'mm') { await mmFree(); const per = xCtx.get(text)?.per || khoWho(id); if (per && cfg.feel !== false) body.messages[0].content = guide(per); if (!body.messages[0].content) body.messages.shift(); } capReal(X).catch(() => {}); capStop(X.id, body.text.length); flyN[X.id] += need = body.text.length; if (X.id === 'iw') { const c = xCtx.get(text) || {}, plain0 = cfg.feel !== false && !/\[(?:say|whisper|shout)/.test(body.text) && c.nar; if (c.prev?.length || plain0) body.synthesisContext = { ...(c.prev?.length ? { previousRequests: c.prev.map(text => ({ text })) } : {}), ...(plain0 ? { reasoning: 'REASONING_ON', reasoningContext: c.nar } : {}) }; } if (!/[\p{L}\p{N}]/u.test(bare(body.text).replace(/<[^>]*>/g, ''))) throw new FishErr(-6, 'Câu này không có lời để đọc.');
      if (/^ref:/.test(body.audio?.voice || '')) body.audio.voice = await mmRef(X, id);
      for (let i = 0; ; i++) {
        const r = await within(xReq(X, 'POST', url, JSON.stringify(body), X.key, X.id === 'mm' ? 45000 : 25000), X.id === 'mm' ? 47000 : 27000, X.name + ' trả lời quá lâu.'); let a = null, n = 0;
        if (r.st >= 200 && r.st < 300) { if (X.id === 'el') { a = r.buf; n = (+(r.hs.match(/(?:^|\n)character-cost:\s*(\d+)/i) || [])[1] || 0) * 2; } else if (X.id === 'mm') { a = mmAudio(xJson(r.buf)); } else { const j = xJson(r.buf), z = j.result || j; try { a = Uint8Array.from(atob(z.audioContent || ''), c => c.charCodeAt(0)).buffer; } catch {} n = +z.usage?.processedCharactersCount || 0; } }
        if (isTone(a) && X.id === 'iw' && !spare && !/slowly|drawl|drunk/.test(body.text) && tooLong(a, body.text, lang) && !capHit('iw', body.text.length)) { xAdd(X, n || [...body.text].length); save('xmin_iw', minOf() + a.byteLength / 960000); spare = a; body.deliveryMode = 'STABLE'; body.audioConfig.speakingRate = Math.min(1.45, Math.round(((body.audioConfig.speakingRate || 1) + .1) * 100) / 100); delete body.synthesisContext; continue; }
        if (isTone(a)) { if (spare && spare.byteLength < a.byteLength) a = spare; const secs = a.byteLength / 960000, slowly = (text.match(/\[[^\]]+\]/g) || []).some(c => iwSlow(c.toLowerCase())); if (X_FIX.test(id)) a = await smooth(a, body.text, lang, (X.id === 'mm' ? mmPace() : iwPace()) * (sp || 1), slowly); putClip(k, a); xAdd(X, n || [...body.text].length); if (X.real) X.real.left -= (n || body.text.length) / 2; if (X.id === 'iw') save('xmin_iw', minOf() + secs); capWarn(X.id); return a; }
        const e = r.st >= 200 && r.st < 300 ? Object.assign(new FishErr(-6, X.name + ' trả về tệp rỗng.'), { again: 1 }) : xFail(X, r);
        // máy chủ chê tham số nào thì bỏ dần, giữ lời thoại và lời dặn tới cuối
        if (e.bad) { if (body.audio?.format === 'mp3') { body.audio.format = 'wav'; continue; } if (body.messages?.length > 1) { body.messages.shift(); continue; } if (body.synthesisContext) { delete body.synthesisContext; continue; } if (body.voice_settings) { delete body.voice_settings; continue; } if (body.deliveryMode) { delete body.deliveryMode; continue; } if (body.language_code || body.language) { delete body.language_code; delete body.language; continue; } }
        if (spare) { putClip(k, spare); return spare; } if (!e.again || i > 3) throw e; await nap(e.again * 1000 * (i + 1));
      }
    } finally { flyN[X.id] -= need; X.on--; xNext(X); } })().finally(() => jobs.delete(k));
    jobs.set(k, p); return p;
  }
  const xRow = (X, v) => {
    if (X.id === 'el') {
      const b = v.labels || {}, vl = Array.isArray(v.verified_languages) ? v.verified_languages : [], nat = ctTone(b.language || vl[0]?.language || 'en'), sp = [...new Set([nat, ...vl.map(x => ctTone(x.locale || x.language))])].filter(Boolean), pv = {}; for (const x of vl) if (x.preview_url) pv[ctTone(x.locale || x.language)] = x.preview_url; if (v.preview_url && !pv[nat]) pv[nat] = v.preview_url;
      return { id: 'el:' + v.voice_id, name: cleanName(v.name) || 'Không tên', desc: tidy([v.category === 'generated' && 'Giọng bạn tự thiết kế', v.category === 'professional' && !v.is_owner && 'Cần gói trả phí', b.descriptive || b.description, b.age, b.use_case, v.description].filter(Boolean).join('. ').replace(/_/g, ' ')).slice(0, 160), pv, g: b.gender === 'female' ? 'f' : b.gender === 'male' ? 'm' : '', nat, sp };
    }
    const nat = ctTone(v.languageCode || v.langCode), sp = [...new Set([nat, ...(v.promptLanguages || []).map(ctTone)])].filter(x => x && x !== 'auto'); return { id: 'iw:' + v.voiceId, name: cleanName(v.displayName || v.voiceId), desc: tidy([v.description, ...(v.tags || []).slice(0, 5)].filter(Boolean).join('. ')).slice(0, 160), pv: {}, g: /^f/i.test(v.gender || '') ? 'f' : /^m/i.test(v.gender || '') ? 'm' : '', nat: nat === 'auto' ? '' : nat, sp };
  };
  function xLoad(X, tell) {
    if (X.id === 'mm') { X.all = new Map(mmRows().map(v => [v.id, v])); X.done = true; tell?.(); return Promise.resolve(); }
    if (X.done) return Promise.resolve(); if (X.job) return X.job; X.all = X.all || new Map();
    return X.job = (async () => { let cur = ''; for (let i = 0; i < 20; i++) {
      const u = X.id === 'el' ? `${X.api}/v2/voices?page_size=100${cur ? '&next_page_token=' + encodeURIComponent(cur) : ''}` : `${X.api}/voices/v1/voices?pageSize=500${cur ? '&pageToken=' + encodeURIComponent(cur) : ''}`; let r; for (let z = 0; ; z++) { r = await xReq(X, 'GET', u); if (r.st === 200 || z > 1 || (r.st >= 400 && r.st < 500 && r.st !== 429)) break; await nap(700); }
      if (r.st !== 200) throw xFail(X, r, true); const j = xJson(r.buf);
      for (const v of j.voices || []) if (X.id === 'el' ? /^[A-Za-z0-9]{16,40}$/.test(v.voice_id || '') && !v.is_legacy : /^[^\s|,[\]]{1,160}$/.test(v.voiceId || '')) { const w = xRow(X, v); X.all.set(w.id, w); }
      tell?.(); const nx = X.id === 'el' ? j.has_more && j.next_page_token : j.nextPageToken; if (!nx || nx === cur) break; cur = nx;
    } X.done = true; })().finally(() => { X.job = null; });
  }
  /* Nghe thử: có mẫu đúng thứ tiếng thì phát mẫu, không tốn lượt. Còn lại đọc một câu ngắn bằng thứ tiếng đang chọn */
  async function xSample(a, lang, style) {
    const X = xOf(a.id), v = X.all?.get(a.id), k = (X.id === 'mm' ? 'xs2|' : 'xs|') + lang + a.id; if (!style) { const hit = await getClip(k); if (isTone(hit)) return hit;
      if (isKho(a.id)) { if (!X.key) throw new FishErr(-6, 'Chưa nối MiMo.'); if (Date.now() < X.rest) throw new FishErr(-6, X.why + '.'); await mmFree(); capStop('mm', 0); const s = mmSlug(a.id); if (!mmRefs.has(s) && !load('mma_' + s, '') && !(await idb('readonly', x => x.get(khoKey(s))))) toast('Lần đầu nghe nên MiMo đang dựng giọng này, đợi vài giây.'); const u = await mmRef(X, a.id); if (mmParts(a.id)[3] === lang) { const b = await smooth(await toBuf(u), khoText(mmParts(a.id)[1], lang), lang, mmPace()); putClip(k, b); return b; } }
      try { let b = null; if (X.id === 'mm') { const u = mmParts(a.id) && mmParts(a.id)[3] === lang && load('mma_' + mmSlug(a.id), ''); if (u) b = await toBuf(u); } else if (X.id === 'el') { const u = v?.pv[lang]; if (/^https:\/\/(?:storage\.googleapis\.com|(?:[\w-]+\.)*elevenlabs\.io)\//.test(u || '')) b = await within(get(u, {}, 'arraybuffer'), 8000); } else if (v && v.nat === lang) { const r = await within(xReq(X, 'GET', `${X.api}/tts/v1/voice:preview?voice_id=${encodeURIComponent(a.id.slice(3))}&model_id=inworld-tts-2`), 8000); if (r.st === 200) b = Uint8Array.from(atob(xJson(r.buf).audioContent || ''), c => c.charCodeAt(0)).buffer; } if (isTone(b)) { putClip(k, b); return b; } } catch {} }
    return xClip(withCue(SAMPLE[lang] || SAMPLE.zh, style), lang, a.id);
  }
  async function xJoin(X, k) {
    if (X.busy) return; k = k.replace(/^Basic\s+/i, '').trim(); X.err = ''; if (!X.okKey(k) && !(X.id === 'mm' && /^tp-/i.test(k))) { X.err = `Khóa ${X.name} chưa đúng. Chép lại nguyên dòng rồi dán lần nữa.`; return renderSheet(); } X.busy = true; renderSheet();
    if (X.id === 'mm' && /^tp-/i.test(k)) { X.busy = false; X.err = 'Đây là khóa của gói Token Plan trả tiền. Tạo khóa thường, bắt đầu bằng sk-.'; return renderSheet(); }
    const r = X.id === 'mm' ? await xReq(X, 'POST', X.api + '/v1/chat/completions', JSON.stringify({ model: 'mimo-v2.5-tts', messages: [{ role: 'assistant', content: '你好。' }], audio: { format: 'mp3', voice: '苏打' } }), k) : await xReq(X, 'GET', X.api + (X.id === 'el' ? '/v2/voices?page_size=1' : '/voices/v1/voices?pageSize=1'), undefined, k); X.busy = false;
    if (r.st >= 400 && r.st < 500 && r.st !== 429 && (X.id !== 'mm' || [401, 403].includes(r.st))) { const e = xFail(X, r, true); X.err = e.message + (/tạo khóa mới/i.test(e.message) ? '' : ' Tạo khóa mới rồi dán lại nhé.'); X.rest = 0; return renderSheet(); }
    if (k !== X.key && load('xlast_' + X.id, '') !== k.slice(-8)) { save('xq_' + X.id, {}); save('out_' + X.id, null); save('xmin_iw', X.id === 'iw' ? 0 : minOf()); } save('xlast_' + X.id, k.slice(-8)); X.real = null; X.realAt = 0; X.key = k; save('xk_' + X.id, k); X.rest = 0; X.all = null; X.done = false; renderSheet(); toast(r.st === 200 ? `Đã nối với ${X.name}.` : 'Đã lưu khóa. Chưa kiểm được vì mạng chậm, bạn cứ nghe thử.');
  }
  function xView(X) {
    if (X.key) capReal(X).catch(() => {}); const inp = h('input', { type: 'password', autocomplete: 'off', placeholder: X.hint, 'aria-label': 'Khóa ' + X.name, disabled: X.busy, oninput: e => { const k = e.target.value.trim(); if (k && (e.inputType === 'insertFromPaste' || (X.id === 'el' && /^sk_[a-f0-9]{48}$/.test(k)))) xJoin(X, k); }, onchange: e => { const k = e.target.value.trim(); if (k) xJoin(X, k); } }), off = Date.now() < X.rest;
    return [head(X.name, true),
      X.key ? list(h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('check')), h('span', { class: 'tx' }, h('b', {}, 'Đã nối'), h('span', { class: 'dim' }, 'Khóa kết thúc bằng ' + X.key.slice(-4))), h('button', { class: 't', onclick: () => { X.key = ''; save('xk_' + X.id, ''); renderSheet(); } }, 'Gỡ khóa')),
        h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('chart')), h('span', { class: 'tx' }, h('b', {}, `${X.month ? 'Tháng này đã' : 'Đã'} dùng khoảng ${num(xUsed(X))} ký tự`), h('span', { class: 'dim' }, X.real ? `ElevenLabs báo còn khoảng ${num(X.real.left * 2)} ký tự` : X.left))))
        : h('div', { class: 'c', style: 'margin-top:0' }, h('h3', {}, 'Diễn cảm xúc theo lời dặn, có tiếng nhanh'), h('p', { class: 'dim' }, X.deal)),
      ...(X.key && X_FIX.test(X.id + ':') ? [sec('Nhịp nói'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Nhịp nói của ' + X.name }, ...Object.entries(IW_PACE).sort((a, b) => a[0] - b[0]).map(([k, n]) => h('button', { 'aria-pressed': String((X.id === 'mm' ? mmPace() : iwPace()) === +k), onclick: () => { cfg[X.id === 'mm' ? 'mmr' : 'iwr'] = +k; saveCfg(); renderSheet(); } }, n))), h('p', { class: 'note' }, 'Đổi nhịp thì câu cũ phải tạo lại, có tính lượt.')] : []), ...(X.key ? capRow(X.id) : []), X.key && off && !capHit(X.id) && h('p', { class: 'err', role: 'status' }, X.why + '. Trong lúc đó tool đọc bằng giọng của máy.'), X.key && off && !capHit(X.id) && h('button', { class: 'b w', onclick: () => { X.rest = 0; renderSheet(); } }, 'Thử lại ngay'),
      !X.key && h('p', { class: 'note' }, X.how), ...(X.key ? [] : keyBtns(X.keys, X.up)), !X.key && h('div', { style: 'margin:10px 0' }, inp), X.busy && h('p', { class: 'dim', role: 'status' }, 'Đang kiểm khóa…'), X.err && h('p', { class: 'err', role: 'alert' }, X.err),
      X.key && h('p', { class: 'note' }, `Để dùng: mở nhân vật, bấm Tìm giọng, chọn mục ${X.name}. Nghe lại câu cũ không tốn lượt. Tool không làm sẵn câu bạn chưa nghe, để khỏi hao lượt.`), X.key && X.tip && h('p', { class: 'note' }, X.tip), ...(X.id === 'mm' && mmMine().length ? [sec('Giọng bạn tự tạo'), list(...mmMine().map(v => h('div', { class: 'nv' }, h('span', { class: 'tx' }, h('b', {}, v.name)), h('button', { class: 't', 'aria-label': 'Xóa ' + v.name, onclick: () => { save('mm_mine', mmMine().filter(x => x.id !== v.id)); save('mma_' + mmSlug(v.id), ''); mmRefs.delete(mmSlug(v.id)); X.done = false; renderSheet(); toast(`Đã xóa ${v.name}.`); } }, 'Xóa'))))] : [])].filter(Boolean);
  }
  /* ---------- Tự ngắt khi hết phần miễn phí ----------
     Dừng sớm một chút trước mức miễn phí, vì tool chỉ đếm được phần dùng trên máy này. Ngắt rồi thì không gửi gì nữa cho tới tháng mới hoặc tới khi người dùng tự nối lại. */
  const CAP = { mm: { n: Infinity }, el: { n: 19000, say: '19.000 trong 20.000 ký tự' }, iw: { n: 60000, min: 60, say: '60 trong 70 phút' }, ct: { n: 19000, say: '19.000 trong 20.000 ký tự' } }, NAMES3 = { mm: 'MiMo', el: 'ElevenLabs', iw: 'Inworld', ct: 'Cartesia', fish: 'Fish' };
  const capOn = id => cfg.cap?.[id] !== false, monthly = id => id !== 'iw' && id !== 'mm', outOf = id => { const o = load('out_' + id, null); return o && (!monthly(id) || o.m === ctMonth()) ? o : null; }, usedOf = id => (id === 'ct' ? ctUsed() : xUsed(XS[id])), flyN = { mm: 0, el: 0, iw: 0, ct: 0 }, minOf = () => (load('xmin_iw', 0) || 0);
  const capHit = (id, need = 0) => { if (!capOn(id)) return ''; const X = XS[id], C = CAP[id], real = X?.real; if (outOf(id)) return `${NAMES3[id]} đã hết phần miễn phí${monthly(id) ? ' tháng này' : ''}, tool đã tự ngắt`; if (usedOf(id) + flyN[id] + need > C.n || (C.min && minOf() >= C.min) || (real && real.left * 2 < need + 600)) return `${NAMES3[id]} sắp hết phần miễn phí${monthly(id) ? ' tháng này' : ''}, tool đã tự ngắt`; return ''; };
  const capStop = (id, need) => { const m = capHit(id, need); if (m) throw new FishErr(-7, m + '.'); }, capOut = id => { if (capOn(id)) save('out_' + id, { m: ctMonth(), t: Date.now() }); };
  const capWarn = id => { const C = CAP[id], k = id + ctMonth(); if (!capOn(id) || load('capw_' + id, '') === k || (usedOf(id) < C.n * .85 && !(C.min && minOf() > C.min * .85))) return; save('capw_' + id, k); toast(`${NAMES3[id]} sắp hết phần miễn phí. Tới mức an toàn tool sẽ tự ngắt.`, false, false, true); };
  // ElevenLabs cho hỏi số lượt thật nếu khóa có quyền xem tài khoản. Không có quyền thì dùng số tự đếm
  async function capReal(X) { if (X.id !== 'el' || !X.key || Date.now() < (X.realAt || 0)) return; X.realAt = Date.now() + 6e5; const r = await xReq(X, 'GET', X.api + '/v1/user/subscription', undefined, X.key, 10000); if (r.st !== 200) return; const j = xJson(r.buf); if (j.character_limit > 0) X.real = { left: Math.max(0, j.character_limit - (j.character_count || 0)), tier: String(j.tier || '') }; if (open && view === 'el') renderSheet(); }
  /* Fish: model miễn phí không được làm số dư giảm. Thấy giảm là ngắt ngay. Không có số dư thì không có gì để trừ */
  const FISH_END = Date.UTC(2027, 0, 1, 8); let fishBal = null, fishAt = 0, fishAsk = null; const fishCut = () => (cfg.model === FREE && capOn('fish') ? load('fishcut', null) : null);
  async function balance() { const x = await get('https://api.fish.audio/wallet/self/api-credit', { Authorization: 'Bearer ' + key }, 'json'); const n = parseFloat(x.credit); return Number.isFinite(n) ? n : null; }
  function fishLook(first) {
    if (cfg.model !== FREE || cfg.turbo || !capOn('fish') || !key) { fishBal = null; return Promise.resolve(); } if (fishAsk) return fishAsk; const late = Date.now() >= FISH_END; if (first ? fishBal != null : Date.now() < fishAt) return Promise.resolve();
    if (!first) fishAt = Date.now() + (late ? 15000 : 6e4); return fishAsk = balance().then(n => { if (n == null) return; if (fishBal != null && n < fishBal - 1e-7 && !cfg.turbo && cfg.model === FREE) { save('fishcut', { t: Date.now(), a: fishBal, b: n }); toast('Số dư Fish vừa giảm dù đang dùng bản miễn phí. Tool đã ngắt Fish để bạn khỏi bị trừ thêm.', false, false, true); if (open && view === 'fish') renderSheet(); } fishBal = n; }, () => {}).finally(() => { fishAsk = null; });
  }
  function capRow(id) {
    const on = capOn(id), why = id === 'fish' ? fishCut() && 'Tool đã ngắt Fish vì thấy số dư bị trừ khi đang dùng bản miễn phí' : capHit(id, 60);
    return [list(sw('check', 'Tự ngắt khi hết miễn phí', id === 'mm' ? 'Nửa ngày xem bảng giá một lần, thấy hết miễn phí là ngắt' : id === 'fish' ? 'Thấy số dư bị trừ khi dùng bản miễn phí là ngắt ngay' : `Dừng ở ${CAP[id].say} để không bị tính tiền`, on, () => { cfg.cap = { ...cfg.cap, [id]: !on }; })),
      why && h('p', { class: 'err', role: 'status' }, why + '. Trong lúc đó tool đọc bằng giọng của máy, câu đã nghe vẫn nghe lại được.'),
      why && (id === 'fish' || outOf(id)) && h('button', { class: 'b w', onclick: () => { if (id === 'fish') { save('fishcut', null); fishBal = null; fishAt = 0; fishRest = 0; } else { save('out_' + id, null); if (XS[id]) XS[id].rest = 0; else ctRest = 0; } renderSheet(); } }, 'Nối lại, tôi đã kiểm tra tài khoản'),
      !on && h('p', { class: 'note' }, 'Đang tắt tự ngắt. Nếu tài khoản có thẻ hoặc số dư, dùng quá phần miễn phí có thể bị tính tiền.')].filter(Boolean);
  }
  let vkErr = '';
  function vnView() {
    vnSync(6e4); const q = vnLeft(), out = q.r <= 1 || q.c < 1 || Date.now() < q.block, inp = h('input', { type: 'password', autocomplete: 'off', placeholder: 'vn_sk_…', 'aria-label': 'Khóa VieNeu', oninput: e => { const k = e.target.value.trim(); if (!k) return; if (/^vn_(?:sk|test)_[\w-]{8,200}$/.test(k)) { vkey = k; save('vkey', k); save('vkout', 0); vnRest = 0; vkErr = ''; renderSheet(); toast('Đã lưu khóa VieNeu.'); } else if (e.inputType === 'insertFromPaste') { vkErr = 'Khóa VieNeu bắt đầu bằng vn_sk_. Chép lại rồi dán lần nữa.'; renderSheet(); } } });
    return [head('Giọng Việt VieNeu', true),
      vkey ? list(h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('check')), h('span', { class: 'tx' }, h('b', {}, 'Đang dùng khóa riêng'), h('span', { class: 'dim' }, 'Khóa kết thúc bằng ' + vkey.slice(-4) + (vkOut() ? '. Hết lượt hôm nay, tool đang dùng phần miễn phí' : ''))), h('button', { class: 't', onclick: () => { save('vkout', 0); vkey = ''; save('vkey', ''); vnRest = 0; renderSheet(); } }, 'Gỡ khóa')))
        : h('div', { class: 'c', style: 'margin-top:0' }, h('h3', {}, out ? 'Hôm nay hết lượt miễn phí' : 'Dùng được ngay, không cần khóa'), h('p', { class: 'dim' }, out ? 'Lượt mới có lại lúc 0 giờ. Trong lúc đó tool đọc bằng giọng của máy.' : `Hôm nay còn ${num(q.c)} ký tự, ${Math.max(0, q.r - 1)} lần tạo giọng. Ai dùng chung wifi thì chung lượt.`)),
      !out && vnRest > Date.now() && h('p', { class: 'err', role: 'status' }, vnSay() + '. Trong lúc đó tool đọc bằng giọng của máy.'), !out && vnRest > Date.now() && h('button', { class: 'b w', onclick: () => { vnRest = 0; closeSheet(); if (Q) goTo(Q.i); } }, 'Thử lại ngay'),
      h('p', { class: 'note' }, 'Để dùng: thêm nhân vật, chọn nói tiếng Việt, rồi bấm Tìm giọng. Câu thoại được gửi sang VieNeu để tạo tiếng. Nghe lại câu cũ và nghe thử giọng không tốn lượt.'),
      !vkey && sec('Muốn nhiều hơn'), !vkey && h('p', { class: 'dim' }, 'Đăng nhập VieNeu, tạo khóa rồi dán vào đây. Tài khoản mới được dùng thử 7 ngày, sau đó là gói trả phí.'),
      !vkey && h('div', { style: 'margin:10px 0' }, inp), !vkey && vkErr && h('p', { class: 'err', role: 'alert' }, vkErr), ...(vkey ? [] : keyBtns('https://www.vieneu.io/#/developer?create=test'))].filter(Boolean);
  }
  /* ---------- Tải sẵn giọng: tạo tiếng cho cả lượt, mười lượt hay cả phiên, giữ trong máy ---------- */
  let dl = null, stock = null, stockAsk = ''; const dlOwn = new Map(), dlBusy = () => !!dl && (dl.st === 'scan' || dl.st === 'run'), dlShow = () => { if (open && (view === 'dl' || view === 'home')) renderSheet(); };
  const titleNow = () => { const t = tidy(D.title.replace(/\s*[|–-]\s*Google AI Studio.*$/i, '')); return /^(?:Google AI Studio|Playground)?$/i.test(t) ? '' : t.slice(0, 60); };
  const blankTurn = t => ((t.querySelector('.turn-content, ms-prompt-chunk, ms-cmark-node') || t).textContent || '').trim().length < 12;
  // Những đoạn mà lúc bấm nghe tool sẽ xin, để tải trước là dùng được ngay
  function dlPieces(t) {
    const ls = linesOf(t), out = []; if (!ls.length) return out;
    for (const u of cfg.follow ? chainOf(ls, ls.length - 1) : ls.map((_, k) => unitOf(ls, k, k))) { if (!useFish(u.v)) { out.push({ skip: 'may' }); continue; } if (isVN(u.v.id) && !vkey) { out.push({ skip: 'vn' }); continue; } for (const y of u.text ? [u.text] : isExt(u.v.id) ? cutsBy(actOf(ls[u.i], u.v).rich, u.v.id) : headFirst(actOf(ls[u.i], u.v).rich, u.lang)) out.push({ y, lang: u.lang, id: u.v.id, k: keyOf(y, u.lang, u.v.id) }); }
    return out;
  }
  async function download(how) {
    if (dlBusy()) return; if (running()) return toast('AI đang viết. Đợi viết xong rồi tải.');
    const me = dl = { st: 'scan', how, n: 0, total: 0, had: 0, may: 0, vn: 0, blank: 0, bad: 0, why: '', seen: 0, of: 0 }, own = cid, stopped = () => dl !== me || me.st === 'stop'; dlShow(); try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch {}
    const all = turns().filter(t => !isUser(t)), at = linesHere()[0][0]?.turn, ts = how === 'one' ? [at || lastModel()].filter(Boolean) : how === 'ten' ? all.slice(-10) : all, todo = new Map(); me.of = ts.length;
    let box = ts[0]; while (box && box !== D.documentElement && !(box.scrollHeight > box.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement; const y0 = box ? box.scrollTop : 0; let moved0 = false;
    // Lượt ở xa thì trang chưa vẽ chữ: cuộn tới cho hiện rồi đọc, xong trả về chỗ cũ
    for (const t of [...ts].reverse()) {
      if (stopped()) break; me.seen++; if (me.seen % 5 === 0) dlShow(); if (cid !== own) { me.st = 'stop'; me.why = 'Bạn đã sang phiên chat khác.'; break; }
      if (blankTurn(t)) { if (!t.getClientRects().length) { me.blank++; continue; } moved0 = true; try { t.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch {} for (let i = 0; i < 16 && blankTurn(t); i++) await nap(150); if (blankTurn(t)) { me.blank++; continue; } await nap(60); }
      try { for (const p of dlPieces(t)) { if (p.skip) me[p.skip]++; else todo.set(p.k, p); } } catch {}
      if (me.seen % 8 === 0) await nap(0);
    }
    if (moved0 && box) box.scrollTop = y0; if (me.st === 'stop' || dl !== me) { dlShow(); return; }
    const has = new Set(await idb('readonly', s => s.getAllKeys()) || []), list = [...todo.values()].filter(p => !has.has(p.k)); me.had = todo.size - list.length; me.total = list.length; me.st = 'run'; const name = titleNow(); if (name) { const m = load('ctitle', {}); m[own] = name; for (const k of Object.keys(m).slice(0, -80)) delete m[k]; save('ctitle', m); } dlShow();
    let i = 0, streak = 0; const T = Date.now(); const work = async () => {
      while (!stopped() && i < list.length) {
        const p = list[i++]; let ok = false; dlOwn.set(p.k, own);
        for (let n = 0; n < 3 && !stopped(); n++) {
          while (!stopped() && Date.now() < fishRest && !isExt(p.id)) await nap(400); if (stopped()) return;
          try { await fishClip(p.y, p.lang, p.id); ok = true; break; } catch (e) {
            if ([401, 402].includes(e.code) || e.code === 429 || e.code === -7) { if (!stopped()) { me.st = 'stop'; me.why = e.code === 429 ? 'Fish báo gọi quá nhiều, hôm nay có thể đã chạm giới hạn. Để lát nữa rồi tải tiếp.' : e.message; } return; }
            if (e.code === 400 || e.code === 403 || e.code === 404) break; await nap(1500);
          }
        }
        dlOwn.delete(p.k); if (stopped()) return;
        if (ok) { await nap(120); if (!(await idb('readonly', s => s.getKey ? s.getKey(p.k) : s.get(p.k)))) { me.st = 'stop'; me.why = 'Máy không lưu thêm được, có thể bộ nhớ trình duyệt đã đầy. Xóa bớt kho bên dưới.'; return; } me.n++; streak = 0; } else { me.bad++; if (++streak >= 5) { me.st = 'stop'; me.why = 'Fish lỗi nhiều lần liền. Để lát nữa rồi tải tiếp.'; return; } }
        me.ms = (Date.now() - T) / Math.max(1, me.n + me.bad); dlShow();
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, BACK) }, work)); for (const p of list) dlOwn.delete(p.k); if (dl !== me) return; if (me.st === 'run') { me.st = 'done'; toast(me.total ? `Đã tải xong ${me.n} đoạn giọng.` : 'Không có đoạn nào cần tải thêm.'); } else if (me.why) toast(me.why); stock = null; dlShow();
  }
  const DL_KEEP = /^(?:keep\||fxpack\||ufx\|)/;
  async function countStock() {
    const d = await db(), by = {}; let n = 0, b = 0; if (d) await new Promise(r => { try { const q = d.transaction('a').objectStore('a').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return r(); if (!DL_KEEP.test(c.key) && !/^at\|/.test(c.key)) { const z = c.value.b?.byteLength || 0, w = c.value.c || ''; (by[w] ||= { n: 0, b: 0 }); by[w].n++; by[w].b += z; n++; b += z; } c.continue(); }; q.onerror = () => r(); } catch { r(); } });
    stock = { n, b, by }; if (open && view === 'dl') renderSheet();
  }
  async function dropStock(w) {
    const d = await db(); if (d) await new Promise(r => { try { const q = d.transaction('a', 'readwrite').objectStore('a').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return r(); if (!DL_KEEP.test(c.key) && (w === null || (c.value.c || '') === w)) c.delete(); c.continue(); }; q.onerror = () => r(); } catch { r(); } });
    mem.clear(); memB = 0; owed.clear(); atMem.clear(); stock = null; stockAsk = ''; dl = dlBusy() ? dl : null; countStock();
  }
  const mbOf = b => b < 1e5 ? 'dưới 0,1 MB' : (b / 1048576).toFixed(b < 1e7 ? 1 : 0).replace('.', ',') + ' MB';
  function dlView() {
    if (!stock) { stock = { n: -1, b: 0, by: {} }; countStock(); } const x = dl, busyNow = dlBusy(), names = load('ctitle', {}), left = x && x.st === 'run' && x.ms && x.n + x.bad > 3 ? Math.ceil((x.total - x.n - x.bad) * x.ms / 60000) : 0;
    const line = !x ? '' : x.st === 'scan' ? `Đang đọc truyện, ${x.seen} trên ${x.of} lượt` : x.st === 'run' ? `Đã tải ${x.n} trên ${x.total} đoạn` + (left ? `, còn khoảng ${left} phút` : '') : x.st === 'done' ? (x.total ? `Đã tải xong ${x.n} đoạn.` : 'Không có đoạn nào cần tải thêm.') : `Đã dừng sau ${x.n} đoạn. ${x.why}`;
    const extra = x && !busyNow ? [x.had && `${x.had} đoạn đã có sẵn`, x.bad && `${x.bad} đoạn Fish không tạo được`, x.may && `${x.may} câu dùng giọng của máy, không cần tải`, x.vn && `${x.vn} câu giọng VieNeu bỏ qua để khỏi hết lượt miễn phí`, x.blank && `${x.blank} lượt cũ đang ẩn nên chưa tải. Kéo lên cho hiện chữ rồi tải lại`].filter(Boolean) : [], pct = x?.st === 'run' && x.total ? Math.round((x.n + x.bad) / x.total * 100) : x?.st === 'scan' ? 2 : 0;
    const who = w => names[w] || (w && chats[w]?.voices?.[0]?.names?.[0] && chats[w].voices[0].names[0] !== ALL ? 'Chat với ' + chats[w].voices[0].names[0] : '') || (w === cid ? 'Phiên đang mở' : w ? 'Phiên chat khác' : 'Đoạn mẫu và phần lưu trước đây'), rows = Object.entries(stock.by).sort((a, b) => (b[0] === cid) - (a[0] === cid) || b[1].b - a[1].b);
    const del = (w, label) => h('button', { class: 'b s', disabled: busyNow, 'aria-label': (stockAsk === String(w) ? 'Chắc chắn xóa ' : 'Xóa ') + label, onclick: () => { if (stockAsk !== String(w)) { stockAsk = String(w); renderSheet(); } else dropStock(w); } }, stockAsk === String(w) ? 'Chắc chưa?' : 'Xóa');
    return [head('Tải sẵn giọng', true),
      !key && !vkey ? h('p', { class: 'dim' }, 'Nối Fish trước đã, rồi tool mới tạo giọng để tải được.') : h('p', { class: 'dim' }, 'Tạo tiếng cho các câu thoại rồi giữ trong máy. Bấm nghe là có ngay, không phải đợi.'),
      !key && !vkey && h('button', { class: 'b p w', style: 'margin-top:10px', onclick: () => go('fish') }, 'Nối Fish'),
      x && h('div', { class: 'c', role: 'status' }, h('b', {}, line), busyNow && h('div', { style: 'height:6px;border-radius:9px;background:var(--g-line);margin:12px 0;overflow:hidden' }, h('div', { style: `height:100%;border-radius:9px;background:var(--g-ac);width:${Math.max(3, pct)}%` })), ...extra.map(t => h('p', { class: 'dim', style: 'margin-top:4px' }, t + '.')), busyNow && h('button', { class: 'b w', onclick: () => { x.st = 'stop'; x.why = 'Phần đã tải vẫn được giữ.'; renderSheet(); } }, 'Dừng')),
      !busyNow && (key || vkey) && sec('Tải'), !busyNow && (key || vkey) && list(nav('play', 'Lượt đang xem', '', '', () => download('one')), nav('flow', '10 lượt gần nhất', '', '', () => download('ten')), nav('book', 'Cả phiên chat', 'Có thể lâu và tốn nhiều lượt Fish', '', () => download('all'))),
      busyNow ? h('p', { class: 'note' }, 'Cứ đọc truyện bình thường, tool tải ngầm. Giữ trang này mở và sáng màn hình cho tới khi xong.') : h('p', { class: 'note' }, 'Bốn đoạn một lúc, mỗi đoạn mất khoảng mười mấy giây. Đoạn nào đã có thì bỏ qua.'),
      !busyNow && sec('Kho trong máy'), !busyNow && (stock.n < 0 ? h('p', { class: 'dim' }, 'Đang đếm…') : !stock.n ? h('p', { class: 'dim' }, 'Chưa có đoạn nào.') : h('p', { class: 'dim' }, `${stock.n} đoạn, ${mbOf(stock.b)}. Giữ tối đa 1.500 đoạn, đầy thì bỏ đoạn cũ nhất.`)),
      !busyNow && stock.n > 0 && list(...rows.slice(0, 30).map(([w, z]) => h('div', { class: 'v' }, h('div', { class: 'i' }, h('b', {}, who(w)), h('span', { class: 'dim' }, `${z.n} đoạn, ${mbOf(z.b)}`)), del(w, who(w))))), !busyNow && stock.n > 0 && rows.length > 1 && h('div', { style: 'margin-top:10px' }, del(null, 'cả kho'), h('span', { class: 'dim' }, '  Xóa cả kho')),
      h('p', { class: 'note' }, 'Đổi giọng hay chỉnh Diễn cảm thì câu cũ phải tạo lại. Xóa dữ liệu trình duyệt của AI Studio là mất kho.')].filter(Boolean);
  }
  function taleView() {
    const th = !!D.querySelector('.lmp-ttsbtn') || D.documentElement.hasAttribute('data-lmp-tts'), v = phoneVoice('vi');
    return [head('Đọc cả diễn biến', true),
      list(sw('book', 'Đọc cả diễn biến', 'Giọng máy đọc lời kể, Char đọc thoại của mình', cfg.tale, () => { cfg.tale = !cfg.tale; }),
        sw('say', 'Đọc cả bản dịch', 'Giọng máy đọc nghĩa tiếng Việt sau câu ngoại ngữ', cfg.taleTr, () => { cfg.taleTr = !cfg.taleTr; }),
        th && sw('star', 'Dùng nút loa của theme', 'Bấm nút loa dưới tin là đọc cả tin, Char có giọng riêng', cfg.tts, () => { cfg.tts = !cfg.tts; })),
      v === null && h('p', { class: 'err', role: 'alert' }, 'Máy chưa có giọng tiếng Việt nên chưa đọc được lời kể. Xem cách tải ở mục Giọng của máy.'),
      h('div', { class: 'g', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: () => { stop(); const tk = token, [how, uri] = teller('vi'); setState('play'); playPhone('Gió đêm lùa qua khe cửa. Anh ngẩng lên, im lặng một lúc lâu.', 'vi', tk, how, uri).catch(e => toast(e.message, false, e.code === -5)).finally(() => { if (tk === token) setState('idle'); }); } }, 'Nghe thử giọng kể')),
      h('p', { class: 'note' }, th ? 'Giọng, tốc độ và cao độ của lời kể lấy theo mục đọc giọng nói trong theme.' : 'Lời kể dùng giọng tiếng Việt có sẵn trong máy.')].filter(Boolean);
  }
  function telView() {
    const on = callOn(), mk = mkOf(), own = [...mk.s, ...mk.e].slice(0, 6);
    return [head('Gọi điện', true),
      list(sw('tel', 'Đọc luôn khi gọi điện', 'Thoại hiện tới đâu phát tới đó, không cần chạm', cfg.call, () => { cfg.call = !cfg.call; }),
        cfg.call && sw('say', 'Đang trong cuộc gọi', 'Tool nhận nhầm thì gạt lại ở đây', on, () => { force = { t: lastModel(), on: !on }; putCall({ on: !on }); if (on && Q?.ls[Q.i]?.call) stop(); }),
        sw('mask', 'Diễn cả chất giọng khi gọi', 'Cho giọng trầm, khàn, thì thầm. Tắt thì giữ đúng giọng gốc', cfg.tone, () => { cfg.tone = !cfg.tone; }),
        cfg.call && sw('phone', 'Tiếng như qua điện thoại', 'Chỉ có với giọng Fish', cfg.tel, () => { cfg.tel = !cfg.tel; })),
      h('p', { class: 'note' }, 'Tool nhận ra cuộc gọi từ lời dẫn (bắt máy, đầu dây bên kia, cúp máy), khung cuộc gọi, tin nhắn thoại và lời bạn nhắn. Cúp máy thì ngừng tự đọc.'),
      own.length > 0 && h('p', { class: 'note' }, 'Ký hiệu gọi điện tìm thấy trong prompt: ' + own.join(', '))].filter(Boolean);
  }
  function actView() {
    return [head('Diễn cảm', true),
      list(sw('mask', 'Đọc theo cảm xúc', 'Dựa vào lời dẫn quanh câu thoại, ví dụ "thì thầm", "nghẹn ngào"', cfg.feel, () => { cfg.feel = !cfg.feel; })),
      ...(cfg.feel ? [sec('Diễn đậm tới đâu'), h('div', { class: 'seg' }, ...Object.entries(ACTS).map(([k, n]) => h('button', { 'aria-pressed': String(cfg.act === +k), onclick: () => { cfg.act = +k; saveCfg(); renderSheet(); } }, n))),
        h('p', { class: 'note' }, cfg.act === 1 ? 'Chỉ theo lời dẫn quanh câu thoại.' : cfg.act === 2 ? 'Hiểu thêm nội dung câu thoại và bản dịch. Cuối câu buồn thì giọng tắt dần.' : 'Cảnh khóc, níu kéo, sợ hãi có tiếng nấc, nói ngắt quãng và khoảng lặng dài. Cảnh thường vẫn đọc bình thường.'),
        sec('Chỉ dẫn cho giọng Việt'), h('div', { class: 'seg' }, ...[['vi', 'Tiếng Việt'], ['en', 'Tiếng Anh'], ['no', 'Không gửi']].map(([k, n]) => h('button', { 'aria-pressed': String((cfg.viCue || 'vi') === k), onclick: () => { cfg.viCue = k; saveCfg(); renderSheet(); } }, n))),
        h('p', { class: 'note' }, 'Dành cho giọng Việt của Fish. Đổi rồi bấm Diễn lại trên một câu để so. Giọng nào càng diễn càng sượng thì chọn Không gửi.')] : []),
      sec('Tinh chỉnh'), list(cfg.feel && sw('star', 'Diễn theo tính cách', 'Đọc System instructions để biết nhân vật là người thế nào', cfg.pers, () => { cfg.pers = !cfg.pers; }),
        sw('who', 'Tự nhận ra ai đang nói', 'Hiểu anh, cô là ai và đổi giọng khi hai người đối đáp', cfg.smart !== false, () => { cfg.smart = cfg.smart === false; }),
        sw('who', 'Giọng riêng cho người lạ', 'Người chưa có giọng thì mượn giọng trong Yêu thích hoặc chat khác', cfg.guest !== false, () => { cfg.guest = cfg.guest === false; }),
        sw('flow', 'Đọc liền mạch', 'Gộp các câu gần nhau của một người cho mượt, tiếng ra chậm hơn chút', cfg.flow, () => { cfg.flow = !cfg.flow; }))];
  }
  let favIn = false;
  function takeFavs(t) { const got = readFavs(t || ''); if (!got.length) return false; favs = load('favs', []); const add = [...new Map(got.map(x => [x.id, x])).values()].filter(x => !isFav(x.id)); favs.push(...add); saveFavs(); favIn = false; renderSheet(); toast(add.length ? `Đã thêm ${add.length} giọng vào kho yêu thích.` : 'Các giọng này đã có sẵn trong kho.'); return true; }
  function dirView() {
    const vs = voices(), bi = pers[cid]?.bi;
    return [head('Cho người viết prompt', true), h('p', { class: 'dim' }, 'Chép đoạn cần dùng rồi dán vào System instructions.'),
      h('div', { class: 'c' }, h('h3', {}, 'Để AI tự đạo diễn giọng'), h('p', { class: 'dim' }, 'AI ghi hơi thở, khoảng lặng, cảm xúc ngay trong câu thoại, dạng [thở dài mệt mỏi]. Tool ẩn chữ đó đi và không đọc ra. Ai chưa cài tool thì vẫn thấy. Chỉ dán một trong hai bản.'),
        h('div', { class: 'g' }, copyBtn('Bản kỹ', deepRules, 'b p'), copyBtn('Bản gọn', shortRules, 'b')), h('p', { class: 'note' }, 'Bản kỹ diễn sâu hơn nhưng dài hơn, có kèm mô tả giọng của các nhân vật. Cả hai bản đều dặn AI ghi tên người nói ở đầu mỗi câu thoại, tool dùng để chọn giọng rồi tự ẩn.')),
      h('div', { class: 'c' }, h('h3', {}, 'Thoại tiếng mẹ đẻ'), h('p', { class: 'dim nat' }, bi ? 'Prompt này đã có luật thoại song ngữ, bạn không cần thêm.' : (bi === false ? 'Prompt này chưa có luật thoại song ngữ. ' : 'Dùng khi nhân vật nước ngoài mà chat chỉ có thoại tiếng Việt. ') + 'AI sẽ viết thoại bằng tiếng của nhân vật, kèm bản dịch.'),
        h('div', { class: 'g' }, copyBtn('Chép luật song ngữ', nativeRules, bi ? 'b' : 'b p'))),
      h('div', { class: 'c' }, h('h3', {}, 'Gửi kèm giọng trong prompt'), h('p', { class: 'dim' }, vs.length ? 'Người dùng mở System instructions một lần là có đủ giọng bạn gợi ý, và vẫn đổi sang giọng khác được.' : 'Gắn giọng cho nhân vật ở trang chính trước, rồi quay lại đây để chép.'),
        vs.length > 0 && h('div', { class: 'g' }, copyBtn('Chép đoạn cài giọng', () => 'Các dòng [giọng: …] dưới đây là cài đặt cho công cụ đọc, không nhắc tới và không viết lại trong truyện.\n' + voices().map(tagOf).join('\n'), 'b p'))),
      h('div', { class: 'c' }, h('h3', {}, 'Chia sẻ kho yêu thích'), h('p', { class: 'dim' }, favs.length ? `Kho của bạn có ${favs.length} giọng. Chép mã gửi cho bạn bè, hoặc nhận mã của họ.` : 'Kho đang trống. Chạm hình trái tim cạnh một giọng để cất vào, hoặc nhận kho của người khác.'),
        h('div', { class: 'g' }, favs.length > 0 && copyBtn('Chép mã kho', favCode, 'b'), h('button', { class: 'b', onclick: async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch {} if (!takeFavs(t)) { favIn = true; renderSheet(); layer.querySelector('.fin')?.focus(); } } }, 'Nhận kho từ mã')),
        favIn && h('textarea', { class: 'ta fin', rows: 4, placeholder: 'Dán mã kho vào đây, bắt đầu bằng [kho giọng', 'aria-label': 'Mã kho giọng', oninput: e => takeFavs(e.target.value) }))].filter(Boolean);
  }
  const MODEL_SAY = { [FREE]: 'Không tốn tiền, có cảm xúc, giới hạn lượt dùng', 's3-pro': 'Trừ tiền tài khoản Fish, ít bị giới hạn hơn', 'drama-3': 'Trừ tiền tài khoản Fish, diễn cảm nhất' };
  /* Đo từng chặng một để biết chậm ở mạng, ở Fish, ở giọng, hay ở chỗ gửi nhiều câu cùng lúc */
  let gauge = null;
  async function measure() {
    if (gauge?.on) return; const v = voices().find(x => x.id && !isExt(x.id)), sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' giây', g = gauge = { on: true, rows: [], say: '' }, draw = () => { if (open && view === 'fish') renderSheet(); };
    const lang = v?.lang && v.lang !== 'vi' ? v.lang : 'zh', WORD = { zh: ['好的，我知道了。', '你先坐一会儿。', '今天天气不错。', '我们走吧。', '等我一下。', '真的没关系。'], ja: ['うん、わかった。', 'ちょっと座って。', '今日はいい天気。', 'さあ、行こう。', '少し待って。', '本当に平気だよ。'], ko: ['응, 알겠어.', '잠깐 앉아 있어.', '오늘 날씨 좋다.', '이제 가자.', '조금만 기다려.', '정말 괜찮아.'] }[lang] || ['Okay, I see.', 'Sit for a bit.', 'Nice day today.', 'Let us go now.', 'Wait a moment.', 'It is all fine.'];
    const time = async f => { const t = Date.now(); await f(); return Date.now() - t; }, tts = (n, id) => time(() => request(WORD[n], lang, id, key, cfg.model, false)), step = async (name, f) => { const row = { name, val: 'đang đo…' }; g.rows.push(row); draw(); const ms = await f(); if (/^(?:Câu|Giọng)/.test(name)) noteLat(ms); row.val = sec(ms); draw(); return ms; };
    draw(); const keepA = MOST, keepB = BACK; MOST = BACK = 0;
    try {
      while (using > 0) await new Promise(z => setTimeout(z, 200));
      const net = await step('Mạng tới Fish', () => time(() => get('https://api.fish.audio/model?page_size=1&page_number=1', { Authorization: 'Bearer ' + key }, 'json')));
      const plain = await step('Câu ngắn, giọng mặc định', () => tts(0));
      let a = plain, b = plain; if (v) { a = await step('Câu ngắn, giọng ' + v.names[0], () => tts(1, v.id)); b = await step(`Giọng ${v.names[0]}, lần hai`, () => tts(2, v.id)); }
      let three = 0, cut = false; try { three = await step('Ba câu cùng lúc', () => time(() => Promise.all([3, 4, 5].map(n => tts(n, v?.id))))); } catch { cut = true; g.rows[g.rows.length - 1].val = 'bị ngắt'; }
      const one = !cut && b > 700 && three > b * 2.2; g.solo = b; save('oneway', one ? 1 : 0); g.set = one;
      g.say = !one && b > 20000 ? 'Fish miễn phí đang nghẽn, câu nào cũng lâu dù gửi một mình. Tool sẽ gửi sớm và nhiều câu cùng lúc để có sẵn trước khi bạn chạm.' : net > 3000 ? 'Chậm ở mạng, từ máy bạn tới Fish.' : one ? 'Fish làm lần lượt từng câu. Từ giờ tool sẽ ưu tiên câu bạn chạm, bớt tạo sẵn cùng lúc.' : plain > 5000 ? 'Chậm ở Fish. Câu ngắn, giọng mặc định cũng phải đợi lâu.' : b - plain > 4000 ? `Chậm ở giọng của ${v.names[0]}. Thử giọng khác sẽ nhanh hơn.` : a - b > 4000 ? `Giọng của ${v.names[0]} chỉ chậm ở câu đầu tiên, các câu sau nhanh.` : 'Lúc này Fish trả lời nhanh.';
    } catch (e) { g.rows[g.rows.length - 1] && (g.rows[g.rows.length - 1].val = 'lỗi'); g.say = e.message || 'Không đo được.'; }
    finally { g.on = false; if (g.set !== undefined) { [WIDE[0], WIDE[1]] = g.set ? [2, 1] : [5, 3]; save('lane', lane = !g.set && g.solo > 20000 ? { till: 0, jam: Date.now() + 216e5, solo: g.solo } : { till: 0 }); } setLane(); nextUp(); draw(); }
  }
  function fishView() {
    if (!key) return [head('Fish Audio', true), ...keyView(voices().some(v => v.id && !isExt(v.id))).filter(Boolean)];
    const d = usage()[dayOf()];
    return [head('Fish Audio', true), list(h('div', { class: 'nv' }, h('span', { class: 'ic' }, icon('check')), h('span', { class: 'tx' }, h('b', {}, 'Đã nối'), h('span', { class: 'dim' }, 'Khóa kết thúc bằng ' + key.slice(-4))), h('button', { class: 't', onclick: () => { key = ''; save('key', ''); fishRest = 0; renderSheet(); } }, 'Gỡ khóa')),
        nav('chart', 'Hôm nay đã dùng', d ? `${num(d.n)} ký tự, ${num(d.c)} lần tạo giọng${d.lim.length ? ', đã bị Fish chặn' : ''}` : 'Chưa dùng', '', () => go('use'))),
      narrow() && h('p', { class: 'note', role: 'status' }, `Fish đang chậm${usual() ? `, khoảng ${Math.round(usual() / 1000)} giây mỗi câu` : ''}. Tool đang gửi từng câu một, câu bạn chạm được làm trước.`),
      sec('Model'), list(...Object.entries(MODELS).map(([k, n]) => h('button', { class: 'nv' + (cfg.model === k ? ' on' : ''), 'aria-pressed': String(cfg.model === k), onclick: () => { cfg.model = k; saveCfg(); fishRest = 0; renderSheet(); } }, h('span', { class: 'tx' }, h('b', {}, n), h('span', { class: 'dim' }, MODEL_SAY[k])), h('span', { class: 'ck' })))),
      cfg.model === FREE && list(sw('play', 'Gửi gấp câu đang phải đợi', 'Chỉ câu bạn chạm mà chưa có sẵn mới dùng S3 Pro, thường tới trong vài giây. Trừ tiền Fish, khoảng 300 câu mỗi 1 USD', !!cfg.turbo, () => { cfg.turbo = !cfg.turbo; turboNo = 0; fishBal = null; })), ...(cfg.model === FREE && !cfg.turbo ? capRow('fish') : []),
      h('p', { class: 'note' }, 'Câu đã nghe rồi thì nghe lại không tính thêm.'),
      sec('Giọng tới chậm?'), list(h('button', { class: 'nv', disabled: !!gauge?.on, onclick: () => { stop(); measure(); } }, h('span', { class: 'ic' }, icon('chart')), h('span', { class: 'tx' }, h('b', {}, gauge?.on ? 'Đang đo…' : gauge ? 'Đo lại' : 'Đo tốc độ'), h('span', { class: 'dim' }, 'Gửi vài câu ngắn để biết chậm ở đâu. Không phát tiếng.'))),
        ...(gauge?.rows || []).map(x => h('div', { class: 'nv' }, h('span', { class: 'tx' }, h('span', { class: 'dim' }, x.name)), h('b', {}, x.val)))), gauge?.say && h('p', { class: 'note', role: 'status' }, gauge.say)].filter(Boolean);
  }
  function keyView(want) {
    const inp = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Dán khóa vào đây', 'aria-label': 'Khóa Fish', oninput: e => { const v = e.target.value.trim(); if (e.inputType === 'insertFromPaste' || v.length >= 32) tryKey(v); } });
    return [h('h3', {}, want ? 'Nối Fish để nghe đúng giọng nhân vật' : 'Giọng hay hơn, mỗi nhân vật một giọng'),
      h('p', { class: 'dim' }, 'Làm một lần: đăng nhập Fish, bấm tạo khóa, rồi bấm "Dùng khóa này" hiện ở đáy trang. Câu thoại sẽ được gửi sang Fish để tạo tiếng.'),
      h('button', { class: 'b p w', style: 'margin-top:10px', disabled: keyBusy, onclick: () => { save('flow', Date.now()); openFish('https://fish.audio/app/developers/get-started/'); } }, keyBusy ? 'Đang thử khóa…' : 'Nối Fish'),
      h('button', { class: 't', onclick: async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch {} if (t.trim()) tryKey(t.trim()); else { keyInput = true; renderSheet(); layer.querySelector('input')?.focus(); } } }, 'Đã chép khóa rồi, dán vào'),
      keyInput && h('div', { style: 'margin-top:10px' }, inp), keyErr && h('p', { class: 'err', role: 'alert' }, keyErr)];
  }
  async function tryKey(k) {
    if (k !== key) { save('fishcut', null); fishBal = null; fishAt = 0; }
    if (keyBusy) return; keyErr = '';
    if (/fish\.audio\//i.test(k)) keyErr = 'Đây là link giọng, không phải khóa. Link giọng dán ở trang sửa nhân vật.';
    else if (!/^[\w.-]{20,200}$/.test(k)) keyErr = 'Thứ vừa dán không giống khóa. Chép lại khóa từ Fish, khóa bắt đầu bằng sk-fish-.';
    if (keyErr) { keyInput = true; return renderSheet(); }
    keyBusy = true; renderSheet(); const code = await Promise.race([get('https://api.fish.audio/apikey/self', { Authorization: 'Bearer ' + k }, 'json').then(() => 200, e => e.code || 0), nap(9000).then(() => -1)]); keyBusy = false;
    if (code === 401) { keyErr = 'Fish không nhận khóa này. Chép lại đủ cả khóa rồi dán lần nữa.'; keyInput = true; return renderSheet(); }
    key = k; save('key', k); save('heard', heard = Date.now()); fishRest = 0; warned.clear(); keyInput = false; renderSheet(); toast(code === 200 ? 'Đã nối với Fish.' : 'Đã lưu khóa. Fish đang trả lời chậm nên chưa kiểm được, bạn cứ bấm nghe thử.');
  }
  function editView() {
    const names = h('input', { value: draft.names, placeholder: 'Lâm / 林. Để trống là mọi nhân vật', 'aria-label': 'Tên nhân vật', oninput: e => { draft.names = e.target.value; touch(); const p = layer.querySelector('.ph'); if (p) p.textContent = draftPersona() || draft.note || 'Bạn tự chọn'; } });
    const others = [...new Map(Object.entries(chats).filter(([k]) => k !== cid).flatMap(([, c]) => c.voices).map(v => [v.names[0] + v.id, v])).values()].slice(-12);
    const link = h('input', { placeholder: 'https://fish.audio/m/…', inputmode: 'url', 'aria-label': 'Link giọng', oninput: e => { const id = voiceId(e.target.value); layer.querySelector('.err')?.remove(); if (id) { addAlt({ id, name: '' }); draft.paste = false; formErr = ''; renderSheet(); } else formErr = e.target.value.trim() ? 'Link giọng chưa đúng. Mở giọng trên fish.audio, play.cartesia.ai, elevenlabs.io hoặc vieneu.io rồi chép địa chỉ trang đó.' : ''; } });
    const pick = a => { draft.id = a.id; if (a.g) draft.g = a.g; touch(true); renderSheet(); };
    const row = (a, label, sub) => { const on = draft.id === a.id; return [h('div', { class: 'v' + (on ? ' on' : '') }, hear(a.id ? label : '', 'Nghe thử ' + label, () => !a.id ? preview({ names: [''], lang: draft.lang, id: '' }) : canHear(a.id) ? sample(a, draft.lang, on ? styleNow() : '') : openFish(linkOf(a.id))), h('button', { class: 'i', 'aria-pressed': String(on), 'aria-label': 'Chọn ' + label, onclick: () => pick(a) }, h('b', {}, label), sub && h('span', { class: 'dim' }, sub)), h('span', { class: 'ck' })),
      on && a.id && h('div', { class: 'act' }, h('button', { 'aria-pressed': String(isFav(a.id)), onclick: () => { flipFav(a, draft.lang); renderSheet(); } }, icon(isFav(a.id) ? 'heartOn' : 'heart'), isFav(a.id) ? 'Đã thích' : 'Yêu thích'), h('button', { onclick: () => { draft.alts = draft.alts.filter(x => x.id !== a.id); draft.gone.push(a.id); draft.id = draft.alts[0]?.id || ''; touch(true); renderSheet(); } }, icon('del'), 'Bỏ giọng này'))]; };
    const unnamed = !draft.names.trim() || draft.names === ALL, fresh = unnamed ? freshNames().slice(0, 6) : [], own = draft.names.split('/').map(tidy).filter(Boolean)[0];
    const mine = draft.pic ?? ownPic(own ? [own] : [ALL]), look = mine || fromTheme([own || ALL]), file = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Ảnh nhân vật', onchange: () => { const f = file.files[0]; if (f) shrink(f).then(p => { draft.pic = p; touch(true); renderSheet(); }, () => toast('Không đọc được ảnh này.')); } });
    return [head(own ? own : draft.i < 0 ? 'Nhân vật mới' : 'Sửa giọng', true),
      h('div', { class: 'ph0' }, file, h('button', { class: 'md glass', 'aria-label': 'Đổi ảnh nhân vật', onclick: () => file.click() }, face(own, look), h('span', { class: 'pl' }, icon('cam'))), mine ? h('button', { class: 't', onclick: () => { draft.pic = ''; touch(true); renderSheet(); } }, themePic() ? 'Dùng ảnh của theme' : 'Bỏ ảnh này') : look && h('span', { class: 'dim' }, 'Ảnh lấy từ theme')),
      h('label', { style: 'margin-top:0' }, 'Tên nhân vật'), names,
      fresh.length > 0 && h('div', { class: 'chips wr' }, ...fresh.map(ns => h('button', { 'aria-label': 'Lấy tên ' + ns[0], onclick: () => { draft.names = ns.join(' / '); touch(draft.i >= 0); renderSheet(); } }, ns[0]))),
      h('label', {}, 'Nói tiếng'), h('div', { class: 'seg one' }, ...Object.entries(LANGS).map(([k, n]) => h('button', { 'aria-pressed': String(draft.lang === k), onclick: () => { draft.lang = k; touch(); renderSheet(); } }, n))),
      sec('Giọng'),
      list(...draft.alts.flatMap((a, i) => row(a, a.name || 'Giọng ' + (i + 1), [a.g && 'Giọng ' + GEN[a.g].toLowerCase(), isExt(a.id) ? srcOf(a.id) : !key && 'nghe thử trên trang Fish'].filter(Boolean).join(', '))), ...row({ id: '' }, 'Giọng của máy', 'Có sẵn, không diễn cảm nhiều')),
      h('div', { class: 'add' }, h('button', { class: 'p', onclick: () => draft.lang === 'vi' ? openLib(cfg.vsrc || (key ? 'fish' : 'vn')) : libFrom() ? openLib(libFrom()) : key ? openLib('fish') : openFish('https://fish.audio/discovery/') }, icon('search'), 'Tìm giọng'), h('button', { onclick: () => openLib('fav') }, icon('heart'), 'Yêu thích'), h('button', { 'aria-expanded': String(!!draft.paste), onclick: () => { draft.paste = !draft.paste; renderSheet(); if (draft.paste) layer.querySelector('[inputmode=url]')?.focus(); } }, icon('link'), 'Dán link')),
      draft.paste && h('div', { style: 'margin-top:10px' }, link), formErr && h('p', { class: 'err', role: 'alert' }, formErr),
      needKey(draft) && isExt(draft.id) && h('div', { class: 'c' }, h('p', {}, `Giọng này của ${srcOf(draft.id)}. Chưa nối nên tool đang đọc bằng giọng của máy.`), h('button', { class: 'b p w', style: 'margin-top:10px', onclick: () => { const to = draft.id.slice(0, 2); flush(); draft = null; go(to); } }, 'Nối ' + srcOf(draft.id))),
      needKey(draft) && !isExt(draft.id) && h('div', { class: 'c' }, h('p', {}, 'Giọng này của Fish. Chưa nối Fish nên tool đang đọc bằng giọng của máy.'), h('button', { class: 'b p w', style: 'margin-top:10px', onclick: () => { save('flow', Date.now()); openFish('https://fish.audio/app/developers/get-started/'); } }, 'Nối Fish')),
      sec('Cách nói'),
      list(h('button', { class: 'nv' + (draft.more ? ' op' : ''), 'aria-expanded': String(!!draft.more), onclick: () => { draft.more = !draft.more; renderSheet(); } }, h('span', { class: 'ic' }, icon('mask')), h('span', { class: 'tx' }, h('b', {}, STYLES[draft.style] || draft.style), h('span', { class: 'dim ph' }, draftPersona() || draft.note || 'Bạn tự chọn')), icon('go')),
        draft.more && h('div', { style: 'padding:2px 0 14px' }, h('label', {}, 'Tính cách khi nói'), h('select', { 'aria-label': 'Tính cách khi nói', onchange: e => { draft.style = e.target.value; touch(); renderSheet(); } }, ...Object.entries(STYLES[draft.style] ? STYLES : { ...STYLES, [draft.style]: draft.style }).map(([k, n]) => h('option', { value: k, selected: k === draft.style }, n))),
          h('label', {}, 'Tả thêm chất giọng'), h('input', { value: draft.note, placeholder: 'Ví dụ: trầm ấm, hơi khàn', 'aria-label': 'Tả thêm chất giọng', oninput: e => { draft.note = e.target.value; touch(); layer.querySelector('.nh').textContent = noteHint(); } }), h('p', { class: 'dim nh', style: 'margin-top:5px' }, noteHint()))),
      draft.i < 0 && others.length > 0 && h('label', {}, 'Hoặc lấy lại nhân vật từ chat khác'), draft.i < 0 && others.length > 0 && h('select', { 'aria-label': 'Lấy lại từ chat khác', onchange: e => { const v = others[e.target.value]; if (v) { Object.assign(draft, { names: v.names.join(' / '), lang: v.lang, id: v.id, alts: altsOf(v).map(a => ({ ...a })), style: v.base ?? v.style ?? '', note: v.note || '' }); draft.g = draft.alts.find(a => a.id === draft.id)?.g || draft.g; learnGen(); touch(true); renderSheet(); } } }, h('option', { value: '' }, 'Chọn nhân vật'), ...others.map((v, i) => h('option', { value: i }, v.names.join(' / ')))),
      draft.i >= 0 && h('button', { class: 't bad', style: 'margin-top:14px', onclick: e => { const b = e.currentTarget; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Chạm lần nữa để xóa'; return; } const x = voices().slice(), [out] = x.splice(draft.i, 1); stop(); draft = null; if (out) setDel(out.names, true); setVoices(x); view = 'home'; renderSheet(); } }, 'Xóa nhân vật này'),
      h('div', { class: 'foot' }, h('button', { class: 'b p w', onclick: () => { if (draft.paste && formErr) return renderSheet(); draft.dirty = true; const v = commit(); if (!v) { formErr = 'Chọn một giọng hoặc ghi tên nhân vật trước đã.'; return renderSheet(); } stop(); draft = null; view = 'home'; renderSheet(); saidSaved(v); } }, 'Xong'))
    ].filter(Boolean);
  }
  const favList = (lang, g) => favs.filter(f => f.lang === lang && (!f.g || f.g === g));
  const libFrom = () => { const on = { fish: key, ct: ckey, el: XS.el.key, iw: XS.iw.key, mm: XS.mm.key }; return on[cfg.lsrc] ? cfg.lsrc : ['fish', 'el', 'mm', 'iw', 'ct'].find(k => on[k]) || ''; };
  function openLib(src) { favs = load('favs', []); view = 'lib'; if (!lib || lib.lang !== draft.lang || lib.g !== draft.g) lib = { q: lib?.lang === draft.lang ? lib.q : '', chip: lib?.chip || '', lang: draft.lang, lic: lib?.lic ?? true, g: draft.g, items: [], page: 0 }; if (draft.lang === 'vi' && src !== 'fav') { cfg.vsrc = src === 'fish' && !key ? '' : src; saveCfg(); } else if (src !== 'fav') { cfg.lsrc = src; saveCfg(); } lib.src = src; lib.make = null; if (src !== 'fav' && lib.from !== src) { lib.from = src; lib.items = []; lib.more = false; lib.chip = ''; } renderSheet(); if (src !== 'fav' && !lib.items.length) search(); }
  const CHIPS = { young: 'Trẻ', mature: 'Chững chạc', deep: 'Trầm', soft: 'Mềm, nhẹ', gentle: 'Dịu dàng', cold: 'Lạnh', energetic: 'Năng động', calm: 'Điềm tĩnh', anime: 'Anime', mysterious: 'Bí ẩn', narration: 'Kể chuyện', warm: 'Ấm', husky: 'Khàn', sexy: 'Quyến rũ', cute: 'Dễ thương', elegant: 'Thanh lịch', cheerful: 'Vui tươi', confident: 'Tự tin', whisper: 'Thì thầm', villain: 'Phản diện', old: 'Lớn tuổi' };
  const VCHIP = { north: 'Miền Bắc', central: 'Miền Trung', south: 'Miền Nam', tram: 'Trầm', am: 'Ấm', tre: 'Trẻ', 'nhe nhang': 'Nhẹ nhàng', 'truyen cam': 'Truyền cảm', 'ke chuyen': 'Kể chuyện' };
  async function searchVN(more) {
    const L = lib, n = L.n = (L.n || 0) + 1; L.err = ''; L.busy = true; if (!more) { L.items = []; L.page = 1; } else L.page++; libList();
    try { const all = await vnVoices(); if (n !== L.n) return; const w = flat(L.q).split(/\s+/).filter(Boolean), region = /^(?:north|central|south)$/.test(L.chip), fit = all.filter(v => { if (v.g !== L.g) return false; const t = ' ' + flat(v.name + ' ' + v.desc).replace(/[^a-z0-9]+/g, ' ') + ' '; return (!L.chip || (region ? v.r === L.chip : t.includes(' ' + L.chip + ' '))) && w.every(x => t.includes(x)); }); L.items = fit.slice(0, L.page * 20); L.more = fit.length > L.items.length; }
    catch (e) { if (n !== L.n) return; L.err = e.message; }
    L.busy = false; libList();
  }
  const grouped = src => src === 'ct' || !!XS[src];
  async function searchCT(more) {
    const L = lib, X = XS[L.src]; if (!(X ? X.key : ckey)) return libList(); const n = L.n = (L.n || 0) + 1, show = () => { if (n !== L.n || lib !== L) return; const all = ctPick(L); L.items = all.slice(0, L.page * 40); L.more = all.length > L.items.length; L.tot = [0, 1, 2].map(g => all.filter(x => x.grp === g).length); libList(); };
    L.err = ''; L.badKey = false; L.page = more ? L.page + 1 : 1; const fin = () => (X ? X.done : ctDone); L.busy = !fin(); show(); if (fin()) return;
    try { await (X ? xLoad(X, show) : ctLoad(show)); } catch (e) { if (n !== L.n) return; if (X) { L.badKey = !!e.key; if (!L.items.length) L.err = e.message || `Không tải được danh sách giọng ${X.name}.`; } else if (!L.items.length || e.code === 401 || e.code === 403) L.err = e.code === 401 || e.code === 403 ? 'Cartesia không nhận khóa này. Vào mục Cartesia trong Cài đặt để dán lại.' : 'Không tải được danh sách giọng Cartesia.'; }
    if (n !== L.n) return; L.busy = false; show();
  }
  async function search(more) {
    const L = lib; if (L.src === 'vn') return searchVN(more); if (L.src === 'ct' || XS[L.src]) return searchCT(more); if (!key) return; if (!more) { L.ph = 0; L.page = 0; } const n = L.n = (L.n || 0) + 1; L.busy = true; L.err = ''; if (!more) L.items = []; libList();
    const rest = Object.keys(LANGS).filter(x => x !== L.lang), q = [L.chip, L.q.trim()].filter(Boolean).join(' '); let got = 0;
    try {
      /* Hết giọng gốc của tiếng này thì lấy tiếp giọng gốc tiếng khác. Trang nào lọc xong còn ít thì tải thêm luôn. */
      for (let i = 0; i < 5 && got < 12; i++) {
        L.page++; const r = await listVoices(q, L.ph ? rest : [L.lang], L.page, L.lic); if (n !== L.n) return; const all = r.items || [];
        const it = all.filter(x => /^[0-9a-f]{32}$/.test(x._id) && !x.dmca_taken_down && (!x.type || x.type === 'tts') && !L.items.some(y => y.id === x._id)).map(x => ({ id: x._id, name: cleanName(x.title) || 'Không tên', desc: tidy(x.description || '').slice(0, 160), audio: x.samples?.find(z => z.audio)?.audio, g: genOf(x.tags) || genGuess(x), from: L.ph ? (x.languages || []).map(l => String(l).slice(0, 2)).find(l => LANGS[l]) || '' : '', far: !!L.ph })).filter(x => !L.g || !x.g || x.g === L.g);
        L.items = L.items.concat(it); got += it.length; L.more = r.has_more ?? all.length >= 50; if (!L.more && !L.ph) { L.ph = 1; L.page = 0; L.more = true; } if (!L.more) break; if (it.length) libList();
      }
    }
    catch (e) { if (n !== L.n) return; L.err = e.message || 'Không tải được danh sách.'; L.page = Math.max(0, L.page - 1); }
    L.busy = false; libList();
  }
  function libList() {
    const box = layer.querySelector('.lib'); if (!box) return; const L = lib, fav = L.src === 'fav', items = fav ? favList(L.lang, L.g).slice().reverse() : L.items, old = L.rows || new Map(), rows = L.rows = new Map();
    const cur = items.map(a => { const has = draft.alts.some(x => x.id === a.id), k = [a.id, has, isFav(a.id), !!key].join(); let e = old.get(k);   // giữ lại hàng cũ để nút đang phát không bị mất
      if (!e) e = h('div', { class: 'v' }, hear(a.name, 'Nghe thử ' + a.name, () => canHear(a.id) ? sample(a, L.lang) : openFish(linkOf(a.id))), h('div', { class: 'i' }, h('b', {}, a.name || 'Không tên'), !fav && grouped(L.src) && h('span', { class: 'dim' }, [a.grp === 1 ? `Gốc tiếng ${CT_LANG[a.nat] || a.nat}, nói tiếng ${LANGS[L.lang]} chuẩn` : (a.nat ? 'Gốc tiếng ' + (CT_LANG[a.nat] || a.nat) : 'Chưa rõ tiếng gốc'), L.src !== 'mm' && emo(a) && 'diễn cảm tốt', a.sp.length > 1 && a.grp !== 1 && `nói được ${a.sp.length} thứ tiếng`, !a.g && 'chưa rõ nam hay nữ'].filter(Boolean).join(', ')), !fav && L.src === 'fish' && (a.from || !a.g) && h('span', { class: 'dim' }, [a.from && 'Gốc tiếng ' + LANGS[a.from], !a.g && 'chưa rõ nam hay nữ'].filter(Boolean).join(', ').replace(/^c/, 'C')), a.desc && h('span', { class: 'dim d' }, a.desc)), favBtn(a, L.lang, libList), h('button', { class: 'b s', disabled: has, 'aria-label': 'Thêm ' + a.name, onclick: () => { addAlt(a); libList(); } }, has ? 'Đã thêm' : 'Thêm'));
      rows.set(k, e); return e; });
    const note = t => [h('p', { class: 'dim', style: 'padding:12px 0' }, t)], cut = fav ? -1 : items.findIndex(a => a.far); if (cut >= 0) cur.splice(cut, 0, h('p', { class: 'dim', style: 'padding:18px 0 6px' }, `Giọng gốc tiếng khác, vẫn đọc được tiếng ${LANGS[L.lang]}. Có thể hơi lơ lớ, bạn bấm nghe thử trước.`));
    if (!fav && grouped(L.src)) { const T = L.tot || [0, 0, 0], head3 = [`Giọng gốc tiếng ${LANGS[L.lang]} (${T[0]})`, `Giọng nhiều thứ tiếng, nói tiếng ${LANGS[L.lang]} như người bản xứ (${T[1]})`, `Giọng gốc tiếng khác (${T[2]}). ${L.src === 'ct' ? `Đọc được tiếng ${LANGS[L.lang]} nhưng lơ lớ, nghe thử` : `${L.src === 'mm' && !/zh|en/.test(L.lang) ? `MiMo chỉ cam kết tiếng Trung và Anh, đọc tiếng ${LANGS[L.lang]} có thể sai. Nghe thử` : `Vẫn đọc được tiếng ${LANGS[L.lang]}, có giọng còn hơi lơ lớ. Nghe thử`}`} tốn khoảng 10 đến 25 ký tự.`]; for (let g = 2; g >= 0; g--) { const at = items.findIndex(a => a.grp === g); if (at >= 0) cur.splice(at, 0, h(g < 2 ? 'h3' : 'p', { class: g < 2 ? '' : 'dim', style: 'padding:16px 0 6px;margin:0' }, head3[g])); } if (!T[0] && !L.busy && !L.err && cur.length) cur.unshift(h('p', { class: 'dim', style: 'padding:12px 0 0' }, `${XS[L.src]?.name || 'Cartesia'} không có giọng ${GEN[L.g].toLowerCase()} gốc tiếng ${LANGS[L.lang]} khớp với mục này.`)); }
    box.replaceChildren(...cur, ...(fav ? (cur.length ? [] : note(`Chưa có giọng ${GEN[L.g].toLowerCase()} tiếng ${LANGS[L.lang]} nào. Bấm hình trái tim cạnh giọng bạn thích để cất vào đây.`)) : XS[L.src] && !XS[L.src].key ? [h('div', { class: 'empty' }, h('p', { class: 'dim' }, `Nối ${XS[L.src].name} để có giọng diễn cảm và tới nhanh. ${XS[L.src].deal}`), h('button', { class: 'b p', onclick: () => { const to = L.src; flush(); draft = null; go(to); } }, 'Nối ' + XS[L.src].name))]
      : L.src === 'ct' && !ckey ? [h('div', { class: 'empty' }, h('p', { class: 'dim' }, 'Nối Cartesia để có giọng tới gần như ngay. Miễn phí mỗi tháng, không cần thẻ.'), h('button', { class: 'b p', onclick: () => { flush(); draft = null; go('ct'); } }, 'Nối Cartesia'))]
      : !key && L.src === 'fish' ? [h('div', { class: 'empty' }, h('p', { class: 'dim' }, 'Nối Fish để tìm giọng ngay tại đây.'), h('button', { class: 'b p', onclick: () => { flush(); draft = null; go('fish'); } }, 'Nối Fish'))]
      : L.err ? [h('p', { class: 'err', role: 'alert' }, L.err), L.badKey && XS[L.src] && h('button', { class: 'b p w', style: 'margin-bottom:8px', onclick: () => { const X = XS[L.src]; X.key = ''; X.rest = 0; X.err = ''; save('xk_' + X.id, ''); flush(); draft = null; go(X.id); } }, 'Dán lại khóa ' + XS[L.src].name), h('button', { class: 'b w', onclick: () => search(cur.length > 0) }, 'Thử lại')].filter(Boolean) : L.busy ? note(grouped(L.src) && (XS[L.src] ? XS[L.src].all : ctAll)?.size ? `Đang tải giọng, đã có ${(XS[L.src] ? XS[L.src].all : ctAll).size}…` : 'Đang tải giọng…') : !cur.length ? note(L.lic && L.src === 'fish' ? 'Không có giọng nào khớp với mục này. Thử từ khác, hoặc bật thêm giọng người dùng tải lên.' : 'Không có giọng nào khớp. Thử từ khác.') : L.more ? [h('button', { class: 'b w', style: 'margin-top:8px', onclick: () => search(true) }, 'Xem thêm')] : note('Đã hết danh sách.')));
  }
  function libView() {
    if (lib.make && XS[lib.src]?.key) return mkView(XS[lib.src], lib); lib.make = null;
    const L = lib, fav = L.src === 'fav', vn = L.src === 'vn', ct = grouped(L.src), can = !fav && (vn || (XS[L.src] ? XS[L.src].key : ct ? ckey : key)), inp = h('input', { type: 'search', value: L.q, placeholder: 'Tìm theo tên hoặc kiểu giọng', 'aria-label': 'Tìm giọng', enterkeyhint: 'search', oninput: e => { L.q = e.target.value; clearTimeout(L.t); L.t = setTimeout(() => search(), 600); } });
    setTimeout(() => { layer.querySelector('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); libList(); const sc = layer.querySelector('.sheet'); if (sc && !fav) sc.addEventListener('scroll', () => { if (lib === L && L.src !== 'fav' && L.more && !L.busy && !L.err && L.page < 40 && sc.scrollTop + sc.clientHeight > sc.scrollHeight - 500) search(true); }, { passive: true }); });
    return [head('Giọng tiếng ' + LANGS[L.lang], true, h('div', { class: 'tabs', role: 'tablist' }, ...[...(L.lang === 'vi' ? [['vn', 'VieNeu']] : []), ['fish', L.lang === 'vi' ? 'Fish' : 'Kho Fish'], ['el', 'ElevenLabs'], ['mm', 'MiMo'], ['iw', 'Inworld'], ['ct', 'Cartesia'], ['fav', 'Yêu thích']].map(([k, n]) => h('button', { role: 'tab', 'aria-selected': String(L.src === k), onclick: () => openLib(k) }, n)))),
      can && h('div', { class: 'srch' }, icon('search'), inp),
      h('div', { class: 'fil' }, h('div', { class: 'seg sm', role: 'group', 'aria-label': 'Giọng nam hay nữ' }, ...Object.entries(GEN).map(([g, n]) => h('button', { 'aria-pressed': String(L.g === g), onclick: () => { if (L.g === g) return; L.g = g; L.items = []; L.more = false; setGen(g); stop(); renderSheet(); if (!fav) search(); } }, n))),
        can && h('div', { class: 'chips', role: 'group', 'aria-label': 'Lọc nhanh' }, ...Object.entries(vn ? VCHIP : L.src === 'mm' ? MM_CHIP : CHIPS).map(([k, n]) => h('button', { 'data-k': k, 'aria-pressed': String(L.chip === k), onclick: e => { L.chip = L.chip === k ? '' : k; for (const x of e.currentTarget.parentNode.children) x.setAttribute('aria-pressed', String(x.dataset.k === L.chip)); search(); } }, n)))),
      can && !vn && !ct && h('button', { class: 'nv', role: 'switch', 'aria-checked': String(!L.lic), onclick: () => { L.lic = !L.lic; renderSheet(); search(); } }, h('span', { class: 'tx' }, h('b', {}, 'Thêm giọng người dùng tải lên'), h('span', { class: 'dim' }, L.lic ? 'Đang lấy giọng Fish cấp phép và giọng do AI thiết kế' : 'Nhiều hơn hẳn, nhưng có giọng bắt chước người thật')), h('span', { class: 'sw' })),
      L.lang === 'vi' && !fav && h('p', { class: 'dim', style: 'margin:10px 0 0' }, XS[L.src] ? `Diễn cảm và tới nhanh, dùng khóa ${XS[L.src].name} của bạn.` : ct ? 'Tới nhanh, dùng khóa Cartesia của bạn. Cảm xúc nhẹ hơn Fish.' : vn ? 'Không cần khóa. Đọc rõ, ít diễn cảm.' : 'Diễn được cảm xúc như các tiếng khác, dùng khóa Fish của bạn.'),
      XS[L.src]?.key && (L.src !== 'mm' || /zh|en/.test(L.lang)) && h('button', { class: 'nv mk', onclick: () => { stop(); L.make = { type: L.g === 'f' ? 'sweet' : 'cold', got: [] }; renderSheet(); } }, h('span', { class: 'tx' }, h('b', {}, `Tạo giọng gốc tiếng ${LANGS[L.lang]}`), h('span', { class: 'dim' }, 'Tả kiểu giọng, nghe thử rồi giữ lại')), icon('go')),
      L.src === 'mm' && XS.mm.key && h('p', { class: 'dim', style: 'margin:10px 0 0' }, 'Giọng nào cũng diễn đủ vui, giận, khóc, thì thầm… theo lời thoại. Tên giọng là tính cách sẵn có. Lần đầu nghe phải đợi MiMo dựng giọng.'),
      h('div', { class: 'lib' }),
      h('div', { class: 'foot' }, h('button', { class: 'b p w', onclick: () => { view = 'edit'; stop(); renderSheet(); } }, 'Xong'))].filter(Boolean);
  }
  const num = n => Math.round(n).toLocaleString('vi-VN'), hour = t => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function useView() {
    const u = usage(), today = u[dayOf()] || { n: 0, c: 0, p: 0, lim: [] }, days = Object.keys(u).sort().reverse().slice(0, 14), top = Math.max(1, ...days.map(d => u[d].n)), lim = Object.values(u).flatMap(d => d.lim.slice(0, 1).map(x => x.n));
    return [head('Lượng đã dùng', true),
      h('div', { class: 'c', style: 'margin-top:0' }, h('h3', {}, 'Hôm nay'), h('p', { class: 'big' }, num(today.n) + ' ký tự'), h('p', { class: 'dim' }, `${num(today.c)} lần tạo giọng.${today.p ? ` Model trả phí khoảng ${(today.p * 15 / 1e6).toFixed(3).replace('.', ',')} USD, tính theo giá S3 Pro.` : ''}`), today.lim[0] && h('p', { class: 'err' }, `Fish chặn lần đầu lúc ${hour(today.lim[0].t)}, khi đã dùng ${num(today.lim[0].n)} ký tự.`)),
      h('div', { class: 'c' }, h('h3', {}, 'Bạn thường bị chặn ở đâu'), h('p', { class: 'dim' }, lim.length ? `Đã bị chặn ${lim.length} ngày, thấp nhất ở ${num(Math.min(...lim))} ký tự, cao nhất ở ${num(Math.max(...lim))} ký tự.` : 'Chưa bị chặn lần nào. Fish không công bố con số, nên khi nào bị chặn thì tool ghi lại ở đây.')),
      days.length > 0 && h('div', { class: 'c' }, h('h3', {}, 'Những ngày gần đây'), ...days.map(d => h('div', { class: 'dayr' }, h('span', {}, d.slice(8) + '/' + d.slice(5, 7)), h('span', { class: 'tr' }, h('i', { style: `width:${Math.max(2, u[d].n / top * 100)}%` })), h('span', {}, num(u[d].n)), h('span', { class: 'fl' }, u[d].lim.length ? 'bị chặn' : '')))),
      h('p', { class: 'dim', style: 'margin-top:12px' }, 'Chỉ đếm trên máy này. Nghe lại câu cũ không tính. Chữ Trung, Nhật, Hàn mỗi chữ là một ký tự; tiếng Anh, Nga, Pháp, Đức tính cả dấu cách.')].filter(Boolean);
  }
  function pickView() {
    return [head('Dùng giọng này cho ai?', true), h('p', { class: 'dim' }, picked.name || 'Giọng vừa lấy từ Fish'), h('div', { style: 'height:12px' }), list(...voices().map((v, i) => h('button', { class: 'nv', onclick: () => { startDraft(i); addAlt(picked); renderSheet(); } }, h('span', { class: 'tx' }, h('b', {}, v.names.join(' / '))), icon('go'))), h('button', { class: 'nv', onclick: () => { startDraft(-1); addAlt(picked); renderSheet(); } }, h('span', { class: 'tx' }, 'Nhân vật mới'), icon('plus')))];
  }
  function phoneView() {
    const li = Object.entries(LANGS).map(([k, n]) => { const v = phoneVoice(k); return h('div', { class: 'nv', style: 'min-height:50px' }, h('span', { class: 'tx' }, 'Tiếng ' + n), h('span', { class: 'dim' }, v ? 'Có sẵn' : v === null ? 'Chưa có' : 'Chưa rõ'), v && h('button', { class: 'ib', 'aria-label': 'Nghe thử tiếng ' + n, onclick: () => preview({ names: [''], lang: k, id: '' }) }, icon('play'))); });
    return [head('Giọng của máy', true), list(...li), sec('Tải thêm tiếng'), h('p', { class: 'dim' }, 'Android: mở Cài đặt, tìm "chuyển văn bản thành giọng nói", vào phần cài đặt của công cụ đọc, chọn cài dữ liệu giọng nói rồi tải tiếng cần dùng. Xong thì tải lại trang.'), h('p', { class: 'dim', style: 'margin-top:8px' }, 'Tên mục có thể khác một chút tùy máy.')];
  }
  /* ---------- Nối với Tool Chat & Call: đọc tin ghi âm và cuộc gọi ----------
     Nhận 'ggdoc:say' { id, name, path, tel, items: [{ text, tone }] }, báo lại bằng 'ggdoc:state' { id, st, i, msg } */
  function voiceNamed(name, p) {
    const k = (String(p || '').match(/\/prompts\/([^/?#]+)/) || [])[1], all = load('chats', {}), own = all[k]?.voices || (k === cid ? voices() : []), n = norm(name || ''); if (!n) return null;
    const words = x => norm(x).split(/[\s,./|()\[\]-]+/).filter(w => w.length > 1 || rxCJK.test(w)), mine = words(name), near = v => Math.max(0, ...v.names.filter(x => x !== ALL).map(x => words(x).filter(w => mine.includes(w)).length));
    const find = l => l.find(v => v.names.some(x => norm(x) === n)) || l.find(v => v.names.some(x => x !== ALL && (nameRx(x).test(n) || nameRx(name).test(norm(x)))));
    const whole = v => (v && !v.id && v.src !== 'me' && altsOf(v)[0]?.id ? { ...v, id: altsOf(v)[0].id } : v), others = Object.entries(all).filter(([x]) => x !== k).sort((a, b) => b[1].t - a[1].t).flatMap(([, c]) => c.voices || []);
    let v = whole(find(own)); if (v && !v.id && v.src !== 'me') v = whole(find(others.filter(x => x.id))) || v;
    if (v) { if (k) homeOf.set(v, k); return v; }
    v = own.find(x => x.names[0] === ALL) || find(others.filter(x => x.id)) || find(others); if (v) return whole(v);
    // Tên trong khung nhắn khác tên lúc lưu giọng: chat chỉ có một giọng thì chính là nó, nhiều giọng thì lấy tên giống nhất
    const real = own.map(whole).filter(x => x.id), best = real.slice().sort((a, b) => near(b) - near(a))[0]; if (best && (real.length === 1 || near(best) > 0)) { if (k) homeOf.set(best, k); return best; } return null;
  }
  function spokenOf(it, v) {
    const raw = String(it.text || '').slice(0, 1500); let lang, text;
    if (rxAny.test(raw)) { text = clean(raw.replace(/[（(][^（()）]*[）)]/g, x => rxAny.test(x) ? x : ' ')); lang = rxCyr.test(text) && !rxCJK.test(text) ? 'ru' : rxHangul.test(text) ? 'ko' : rxKana.test(text) ? 'ja' : rxZh.test(text) ? 'zh' : v && /zh|ja/.test(v.lang) ? v.lang : 'zh'; }
    else { const pure = raw.replace(/\[[^\]]*\]|[（(][^（()）]*[）)]/g, ' ').normalize('NFC'), west = v && /^(?:en|fr|de)$/.test(v.lang) ? v.lang : '', viet = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủũứừửữựỳỵỷỹ]/iu.test(pure); lang = west && !viet ? west : latinLang(pure, new Set(west ? [west] : [])) || 'vi'; text = lang === 'vi' ? cleanVi(raw) : cleanLatin(raw); }
    const vp = v?.lang === 'vi' && lang !== 'vi' && viPart((raw.match(/[（(]([^（()）]{2,300})[）)]\s*$/) || [])[1]); if (vp) { const cue = (raw.match(/^\s*((?:\[[^\]]{1,90}\]\s*)+)/) || [])[1] || ''; return { text: [...raw.matchAll(/[（(]([^（()）]{2,300})[）)]/g)].map(m => viPart(m[1])).filter(Boolean).join(' '), lang: 'vi', tone: String(it.tone || '').slice(0, 120), inner: cue + [...raw.matchAll(/[（(]([^（()）]{2,300})[）)]/g)].map(m => viPart(m[1])).filter(Boolean).join(' '), tr: '' }; }
    if (!/\p{L}/u.test(text)) return null; const foreign = rxAny.test(raw), noTr = raw.replace(/[（(][^（()）]*[）)]/g, x => foreign && !rxAny.test(x) ? ' ' : x), tone = String(it.tone || '').slice(0, 120);
    return { text, lang, tone, inner: noTr, tr: foreign || lang !== 'vi' ? (raw.match(/[（(]([^）)]{2,300})[）)]/) || [])[1] || '' : '' };
  }
  /* Diễn cảm như thoại trong truyện: chỉ dẫn AI ghi trong câu, gợi ý giọng, nội dung câu nói, tính cách, và cảm xúc còn đọng từ câu trước */
  let mood = { who: '', at: 0, wet: 0 };
  function actOut(ls, v, who) {
    if (mood.who !== who || Date.now() - mood.at > 24e4) mood = { who, at: 0, wet: 0 };
    ls.forEach((x, i) => {
      if (!cfg.feel) return Object.assign(x, { cues: [], rich: x.text, st: 0, rest: [], n: [...x.text].length });
      const ai = flavor(richOf('', x.inner, rxAny.test(x.inner) ? undefined : x.lang), v), l = { text: x.text, lang: x.lang, tr: x.tr, nar: x.tone, after: '', before: '', prev: '', i, turn: null, wet: mood.wet }, a = actOf(l, v), hint = tagCues(x.tone).slice(0, 2);
      let cues = a.cues, rich = a.rich;
      if (ai) { cues = ai.cues; rich = ai.rich; const own = !/^\s*\[/.test(rich) && (hint[0] || a.cues[0]); if (own) { cues = [own, ...cues]; rich = br(own) + ' ' + rich; } }
      else if (hint.length) { cues = [...new Set([...hint, ...a.cues])].slice(0, 3); rich = cues.map(br).join(' ') + ' ' + rich.replace(/^(?:\s*\[(?!gasping|sobbing|sniffling)[^\]]*\])+\s*/, ''); }
      Object.assign(x, { cues, rich, st: Math.max(a.st || 0, ai?.st || 0), rest: ai?.rest || [], tail: ai?.tail || 0, n: ai?.n || [...x.text].length });
      mood.wet = TEARY.test(cues.join()) || /sobbing|crying|begging|breaking/.test(cues.join()) ? Math.min(2, mood.wet + 1) : Math.max(0, mood.wet - .5); mood.at = Date.now();
    });
    return ls;
  }
  // Nhiều câu liền nhau tạo trong một lần để nối hơi, chỉ dẫn giống câu trước thì không ghi lại
  function joinOut(ls, v) {
    let text = '', last = '', said = 0, tail = 0, st = 0; const rest = [];
    ls.forEach((x, i) => { const cue = x.cues.join('|'), same = i && cue === last && !x.st && !x.rest.length && !SOUND.test(x.cues[0] || ''); if (tail) rest.push([said, tail]); for (const [p, q] of x.rest) rest.push([said + p, q]); tail = x.tail || 0; said += x.n; st = Math.max(st, x.st); if (i) text += (x.st > 1 ? ' [long-break] ' : ' [break] ') + (isVN(v.id) ? '\n' : ''); text += same ? x.text : (!cue && last ? br(baseOf(v) || 'back to a normal, relaxed tone') + ' ' : '') + x.rich; last = cue; });
    return { text, st, rest: rest.map(([p, q]) => [p / said, q]), w: ls.map(x => [...x.text].length + 3) };
  }
  /* Dáng giọng của từng người khi gọi điện, Tool Chat & Call rút từ System instructions rồi gửi sang.
     pace: slow | fast, pitch: low | high, volume: soft | loud, state: đang ở đâu, thân thể và tâm trạng ra sao */
  /* ---------- Hoàn cảnh cuộc gọi ----------
     state là câu tả ngắn do Tool Chat & Call gửi sang, kiểu "trốn trong nhà vệ sinh gọi lén, hồi hộp".
     Tách làm ba lớp: thân thể (ngái ngủ, mệt, gọi lén, say...), nơi chốn (quán, xe, lớp học...), tâm trạng. Mỗi lớp có vài cách diễn, câu khác nhau thì diễn khác nhau. */
  const W0 = '(?<![\\p{L}])(?:', W1 = ')(?![\\p{L}])', sc = (rx, sp, vol, en, vi, more = {}) => ({ rx: new RegExp(W0 + rx + W1, 'u'), sp, vol, en, vi, ...more });
  const BODY = [
    sc('gọi lén|lén (?:gọi|lút|ra|vào|trốn|nghe)|trốn (?:ra|vào|trong|gọi|mẹ|bố|sếp|vợ|chồng|cả)|đang trốn|nói (?:lén|thầm)|thì thầm|lén lút|giấu (?:gia đình|bố|mẹ|mọi người|cả nhà)|sợ (?:ai |người khác |bị )?nghe(?: thấy)?|sợ bị (?:bắt gặp|phát hiện)|cả nhà (?:đang |đã )?ngủ|bên cạnh có người|vụng trộm', 1.02, .8,
      ['whispering, hand over the phone, listening for footsteps', 'hushed whisper, quick and nervous, glancing around', 'whispering close, swallowing the ends of words so nobody hears'], ['thì thầm, che điện thoại, vừa nói vừa canh chừng', 'nói thầm, gấp, sợ có người nghe'], { id: 'hush' }),
    sc('buồn ngủ|ngái ngủ|ngủ gật|ngủ gà|ngủ dậy|(?:vừa|mới) (?:tỉnh|dậy|ngủ)|nửa tỉnh|bị gọi dậy|bị đánh thức|chưa tỉnh|díp mắt|sắp ngủ|lơ mơ|thiu thiu', .92, .86,
      ['half asleep, mumbling, words running together, slow to react', 'drowsy, thick tongue, sentences sinking at the end', 'barely awake, slurring softly, long lazy vowels'], ['ngái ngủ, lầm bầm, chữ dính vào nhau, phản ứng chậm', 'buồn ngủ, giọng lè nhè, cuối câu chìm dần'], { id: 'sleepy' }),
    sc('mệt(?: mỏi| nhoài| lả| rã)?|kiệt sức|rã rời|uể oải|đuối(?: sức)?|thức trắng|thức (?:cả|suốt|khuya)|vắt kiệt|bơ phờ|oải', .93, .92,
      ['worn out, slow, sighing between phrases', 'tired to the bone, energy gone, still trying to sound normal', 'exhausted, breath leaking out, letting sentences drop'], ['mệt rã, nói chậm và nặng, thở ra giữa câu', 'kiệt sức mà vẫn cố nói cho bình thường'], { id: 'tired' }),
    sc('ốm|bệnh rồi|bị bệnh|cảm (?:lạnh|cúm|nắng)|bị cảm|phát sốt|đang sốt|sốt (?:cao|nhẹ|li bì)|viêm họng|đau họng|mất giọng|ho (?:khan|sù sụ)|nghẹt mũi', .94, .88, ['sick, weak and stuffy, stopping to breathe', 'feverish, faint, speaking with effort'], ['đang ốm, yếu, nghẹt mũi, phải dừng lấy hơi'], { id: 'sick' }),
    sc('đau (?:bụng|đầu|dạ dày|lưng|chân|tay)|bị thương|vết thương|đang đau|nén đau|băng bó|chảy máu', .95, .95, ['in pain, jaw tight, pretending it is nothing', 'hurting, breath catching mid-sentence'], ['đang đau, cắn răng, làm như không sao'], { id: 'hurt' }),
    sc('ngà ngà|men rượu|uống rượu|uống say|nhậu say|chuếnh choáng|hơi say|say (?:rượu|xỉn|khướt|mèm|bí tỉ)|đang say|có hơi men', .93, 1.02, ['tipsy, loose and slurred, too honest', 'drunk and warm, words sliding, giggling at nothing'], ['ngà ngà say, giọng lơi, chữ trượt vào nhau, thật thà quá mức'], { id: 'drunk' }),
    sc('thở (?:dốc|hổn hển)|hụt hơi|đang chạy|vừa chạy|chạy bộ|tập (?:gym|tạ|luyện|xong|thể dục)|vừa tập|phòng (?:gym|tập)|leo (?:cầu thang|núi)|vừa đánh nhau|(?:chơi|đá|đánh) (?:bóng|cầu)', 1.03, 1.03, ['out of breath, short phrases between breaths', 'still catching their breath, warm and quick'], ['thở dốc, nói từng cụm ngắn giữa hai nhịp thở'], { id: 'breath' }),
    sc('lạnh (?:cóng|run|buốt|teo)|run vì lạnh|trời (?:rất |đang )?lạnh|rét|tuyết|ngoài trời lạnh|đứng trú,? lạnh', 1, 1, ['shivering from the cold, breath shaking', 'cold, teeth almost chattering, talking fast to keep warm'], ['lạnh run, hơi thở rung, nói nhanh cho đỡ rét'], { id: 'cold' }),
    sc('đang ăn|vừa ăn|nhai|ăn (?:vặt|khuya|dở|mì|cơm|tối|trưa|sáng)|miệng còn', 1, 1, ['talking with food in the mouth, unbothered', 'between bites, pausing to chew'], ['vừa ăn vừa nói, có lúc ngừng để nhai'], { id: 'eat' }),
    sc('vừa khóc|mới khóc|đang khóc|khóc (?:xong|một mình|thầm)|nghẹn|nức nở|rơm rớm|mắt đỏ', .94, .9, ['voice thick after crying, hiding it badly', 'swallowing tears, pausing to steady the voice'], ['giọng đặc vì vừa khóc, cố giấu mà không giấu được'], { id: 'wept' })];
  /* bg: âm nền và độ to, fx: tiếng lẻ thỉnh thoảng nghe thấy phía sau */
  const PLACE = [
    sc('quán (?:cà phê|cafe|trà|nước)|cà phê|tiệm (?:cà phê|bánh|trà|net)|trà sữa', 1.01, 1.04, ['chatting in a cafe, a notch louder than usual', 'relaxed, leaning in to be heard over the chatter'], ['đang ở quán, nói to hơn thường ngày một chút'], { bg: { crowd: .45 }, fx: ['clink', 'dishes', 'pour'] }),
    sc('quán (?:ăn|nhậu|lẩu|nướng|phở|cơm|ồn)|nhà hàng|căng tin|nhà ăn|tiệc|đám cưới|liên hoan|chỗ đông|đông người|đám đông|hội chợ|lễ hội|ồn(?: ào)?', 1.03, 1.12, ['raising the voice over a noisy room, asking again when unsure', 'loud and quick, one hand over the other ear'], ['nói to át tiếng ồn, thỉnh thoảng phải hỏi lại'], { bg: { crowd: .8 }, fx: ['dishes', 'clink'] }),
    sc('quán bar|quán rượu|bar|pub|club|hộp đêm|vũ trường|karaoke|sòng bạc|buổi diễn|concert', 1.04, 1.16, ['half shouting over the noise, laughing it off', 'speaking up close to the phone, loud and loose'], ['gần như hét để át tiếng ồn xung quanh'], { bg: { crowd: 1 }, fx: ['clink', 'clap'] }),
    sc('siêu thị|trung tâm thương mại|chợ(?: đêm)?|cửa hàng|tiệm (?:tạp hóa|quần áo|sách)|đi mua đồ|mua sắm|quầy thu ngân', 1.02, 1.04, ['distracted, looking at things while talking', 'casual, walking around, attention drifting'], ['vừa đi vừa ngó đồ, nói bâng quơ'], { bg: { crowd: .5 }, fx: ['coins', 'steps', 'paper'] }),
    sc('sân bay|nhà ga|ga (?:tàu|xe)|bến (?:xe|tàu|cảng)|trạm xe|sắp lên máy bay|chờ (?:tàu|xe|chuyến)', 1.03, 1.08, ['speaking up in a busy station, one eye on the time', 'hurried, turning away from the crowd to be heard'], ['nói to giữa chỗ đông, vừa nói vừa canh giờ'], { bg: { crowd: .6 }, fx: ['steps', 'notify'] }),
    sc('tàu điện(?: ngầm)?|metro|tàu hỏa|xe lửa|trên tàu|toa tàu', 1, .93, ['keeping it quiet among strangers, short sentences', 'swaying with the train, quiet and brief'], ['nói nhỏ vì quanh toàn người lạ, câu ngắn'], { bg: { train: .7, traffic: .25 }, alt: 1, fx: ['elevator'] }),
    sc('xe buýt|xe (?:khách|đò)|taxi|ngồi (?:trên )?xe|ghế sau|xe công nghệ', 1, .96, ['quiet and casual, staring out the window', 'keeping it down because of the driver'], ['ngồi trên xe, nói vừa đủ nghe, nhìn ra cửa sổ'], { bg: { bus: .6, traffic: .3 }, alt: 1, fx: ['horn'] }),
    sc('lái xe|đang chạy xe|(?:trên|trong) xe(?! buýt| khách| đò| lửa)|kẹt xe|tay lái|đèn đỏ|chạy xe máy|phóng xe', 1, 1.03, ['half focused on driving, stopping mid-sentence then picking it up', 'eyes on the road, answers coming a beat late'], ['vừa lái vừa nói, đang nói bỗng ngưng rồi nói tiếp'], { bg: { car: .6, traffic: .3 }, alt: 1, fx: ['horn', 'brake'] }),
    sc('ngoài (?:đường|phố)|vỉa hè|ngã tư|xuống phố|đông xe|đi bộ|trên đường|vừa đi vừa|qua đường|công trường|hẻm|ngõ', 1.02, 1.06, ['walking outside, voice moving with each step', 'speaking up over the traffic, a little breezy'], ['vừa đi ngoài đường vừa nói, giọng nhún theo bước chân'], { bg: { traffic: .65 }, fx: ['horn', 'steps', 'dog'] }),
    sc('họp|văn phòng|công ty|phòng làm việc|giờ làm|đồng nghiệp|sếp|tăng ca|deadline|chỗ làm|cơ quan', 1.03, .88, ['keeping it short and quiet so coworkers do not hear', 'quick and businesslike on the surface, softer underneath'], ['nói gọn, hạ nhỏ vì quanh có đồng nghiệp'], { bg: {}, fx: ['typing', 'page', 'typing'] }),
    sc('lớp(?: học)?|trong lớp|giờ học|đang học|giảng đường|thư viện|tự học|phòng thi|(?:ở|trong|sân|cổng) trường', 1.02, .8, ['very quiet, quick, hiding the phone', 'speaking under the noise of the room, brief'], ['nói rất nhỏ, nhanh, giấu điện thoại'], { bg: {}, fx: ['page', 'write', 'paper'] }),
    sc('bệnh viện|phòng (?:chờ|khám|bệnh|cấp cứu)|hành lang|đám tang|nhà tang lễ|nghĩa trang|nhà thờ|chùa', .96, .86, ['subdued, lowering the voice out of respect', 'quiet, careful with every word'], ['hạ thấp giọng, giữ ý từng chữ'], { bg: {}, fx: ['steps', 'elevator'] }),
    sc('nấu (?:ăn|cơm|mì|canh)|trong bếp|nhà bếp|rửa bát|rửa chén|chiên|xào', 1.01, 1.03, ['busy cooking, talking over the stove, attention jumping', 'hands full, chatting casually, breaking off to check the pan'], ['vừa nấu vừa nói, có lúc ngưng để ngó nồi'], { bg: {}, fx: ['fry', 'chop', 'dishes', 'boil'] }),
    sc('dọn (?:nhà|dẹp|hàng|phòng|đồ)|giặt đồ|làm việc nhà|đóng cửa tiệm|xếp đồ|soạn đồ', 1.01, 1.02, ['doing chores while talking, slightly breathless', 'casual, moving around, voice coming and going'], ['vừa làm việc nhà vừa nói, giọng lúc gần lúc xa'], { bg: {}, fx: ['rattle', 'cloth', 'steps'] }),
    sc('nhà (?:vệ sinh|tắm)|toilet|(?:đang|vừa) tắm|tắm (?:dở|xong)|bồn tắm|sấy tóc|thay đồ', .99, .98, ['a little caught off guard, voice bouncing off tiles', 'fresh out of the shower, unhurried, drying off'], ['nói trong phòng tắm, hơi bị bất ngờ'], { bg: {}, fx: ['drip', 'cloth'] }),
    sc('chơi game|xem (?:phim|bóng|tivi|đá)|livestream|phòng máy', 1.03, 1.03, ['distracted, half the attention on the screen, reacting suddenly', 'answering late, then all at once'], ['nửa để ý màn hình, đang nói bỗng giật mình'], { bg: {}, fx: ['typing', 'switch'] }),
    sc('trên giường|trong chăn|nằm (?:dài|lười|nghiêng|cạnh)|chăn|trước khi ngủ|mất ngủ|đêm khuya|khuya(?: rồi| khoắt)?|giữa đêm|nửa đêm|ký túc xá', .96, .88, ['late at night, unhurried, talking to one person only', 'lying down, soft and slow, long quiet gaps'], ['đang nằm, nói khẽ và chậm, chỉ nói cho một người nghe'], { bg: { crickets: .16 }, fx: ['cloth', 'bed'] }),
    sc('mưa|dầm mưa|trú mưa|ướt (?:sũng|mưa|hết)', 1, 1.06, ['speaking up over the rain, slightly shivering', 'sheltering from the rain, close to the phone'], ['nói to hơn tiếng mưa, hơi run'], { bg: { rain: .7 }, fx: ['thunder', 'drip'] }),
    sc('sân thượng|ban công|hút thuốc|gió (?:to|lớn|lộng|thổi)|trên núi|đỉnh núi', .97, .98, ['outside in the wind, thoughtful, taking pauses', 'staring into the distance, unhurried'], ['đứng ngoài gió, nói thong thả, có khoảng lặng'], { bg: { wind: .5 }, fx: ['lighter'] }),
    sc('bờ (?:biển|sông|hồ)|bãi biển|ngắm biển|trên (?:thuyền|biển|tàu biển)', .96, .98, ['calm by the water, slow, letting the silence sit', 'windblown and gentle, talking between waves'], ['đứng cạnh nước, nói chậm, để khoảng lặng trôi'], { bg: { sea: .65 }, fx: [] }),
    sc('công viên|trong (?:vườn|rừng)|sân vườn|dắt chó|đi dạo|cắm trại|vùng quê|đồng quê', .98, 1, ['strolling, relaxed, breathing easily', 'open and light, noticing things around'], ['đang đi dạo, giọng thoải mái, nhẹ hơi'], { bg: { birds: .4 }, night: 'crickets', fx: ['grass', 'dog'] }),
    sc('doanh trại|quân doanh|lều|đốt lửa|lửa trại|lò sưởi|thư phòng|tấu chương|cung điện|hoàng cung|trong (?:cung|phủ)|vương phủ|khách điếm|trà lâu', .98, .98, ['measured and composed, an undertone for one person', 'quiet authority, softening on certain words'], ['điềm tĩnh, từ tốn, có chỗ mềm đi'], { bg: { fire: .4 }, fx: ['page', 'pour'] }),
    sc('phim trường|đoàn phim|trường quay|sau (?:sân khấu|cánh gà)|hậu trường|phòng (?:hóa trang|chờ diễn)|sắp (?:diễn|lên sân khấu|thi|thi đấu|vào trận)|trước trận|diễn tập|phỏng vấn', 1.04, .97, ['stealing a moment, nervous energy, trying to sound calm', 'quick, half listening for someone calling them back'], ['tranh thủ gọi, hồi hộp mà làm như bình tĩnh'], { bg: { crowd: .3 }, fx: ['steps', 'clap'] }),
    sc('sóng (?:yếu|kém|chập chờn)|mất sóng|chập chờn|thang máy|tầng hầm|hầm xe', 1, 1.06, ['speaking up over a bad line, repeating a word', 'clipped and loud, unsure the other side can hear'], ['nói to vì sóng yếu, có chữ phải nhắc lại'], { bg: {}, fx: ['elevator'], bad: 1 }),
    sc('bận(?! tâm| lòng)|làm dở|chạy việc|vội|gấp(?: gáp)?|trễ giờ|sắp muộn', 1.07, 1, ['hurried, half focused on something else', 'rushing, sentences bumping into each other'], ['đang vội, câu sau dồn lên câu trước'], { bg: {}, fx: ['steps'] })];
  const MOOD = [
    sc('giận(?! lẫy| dỗi)|cáu|bực|tức|nổi nóng|cãi nhau', 1.04, 1.06, ['irritated, biting off the ends of words', 'angry and trying to keep it down'], ['đang bực, cắn cụt cuối câu']),
    sc('ghen|khó chịu vì', 1, 1, ['jealous, pretending not to care, a beat too casual', 'jealous, voice tight under the joke'], ['ghen mà làm như không để tâm']),
    sc('dỗi|hờn|giận lẫy|giận dỗi|tủi(?: thân)?|ấm ức', .98, .95, ['sulking, short answers, wanting to be coaxed', 'hurt and pouting, voice small'], ['đang dỗi, đáp cụt, chờ được dỗ']),
    sc('lo(?: lắng| âu)?|sốt ruột|đứng ngồi không yên|hoảng(?: loạn| sợ)?|sợ(?! (?:ai|bị|người))|bất an', 1.05, 1, ['worried, words coming a little too fast', 'anxious, asking before the last answer is finished'], ['lo, nói hơi nhanh, chưa nghe hết đã hỏi']),
    sc('hồi hộp|căng thẳng|bối rối|ngại|ngượng|lúng túng|xấu hổ|lần đầu gọi', 1.02, .95, ['nervous, starting over, a tiny laugh', 'shy, voice getting smaller at the end'], ['hồi hộp, nói rồi nói lại, cười ngượng']),
    sc('nhớ|mong|chờ (?:mãi|cả|lâu)|đợi (?:mãi|cả|lâu)', .97, .95, ['missing them, softening at the end', 'longing, not wanting to hang up'], ['nhớ, cuối câu mềm đi']),
    sc('vui(?: vẻ| sướng)?|phấn khích|hào hứng|ăn mừng|thắng|tin tốt|khoe|háo hức|hạnh phúc', 1.05, 1.05, ['genuinely happy, smiling, bright', 'excited, tripping over the words'], ['vui thật, vừa nói vừa cười']),
    sc('trêu|đùa|tinh nghịch|nghịch|cợt', 1.02, 1, ['teasing, a grin in the voice', 'playful, dragging a word out to provoke'], ['trêu, có nụ cười trong giọng']),
    sc('buồn(?! ngủ)|trống rỗng|thất vọng|hụt hẫng|cô đơn|cô độc|lạc lõng', .95, .92, ['sad, hiding it with small talk', 'quiet, pauses a little too long'], ['buồn mà giấu bằng chuyện vặt']),
    sc('có lỗi|hối hận|xin lỗi|ăn năn|chột dạ|giấu chuyện|áy náy', .98, .94, ['guilty, choosing words carefully', 'sorry, hesitating before the hard part'], ['có lỗi, lựa từng chữ']),
    sc('nghi ngờ|dò xét|dò hỏi', .98, .98, ['suspicious, slow, testing the answer'], ['nghi ngờ, chậm rãi dò câu trả lời']),
    sc('nghiêm túc|quyết tâm|dứt khoát|có chuyện quan trọng', .98, 1.02, ['serious, steady, giving each phrase room'], ['nghiêm túc, nói chắc từng ý']),
    sc('dịu dàng|dỗ|an ủi|quan tâm|chiều chuộng|cưng|làm nũng', .97, .95, ['tender, all attention on one person', 'soft and coaxing, in no hurry'], ['dịu dàng, dồn hết chú ý cho người nghe']),
    sc('lạnh nhạt|xa cách|thờ ơ|chán(?: nản| chường)?|hờ hững', .99, .98, ['distant, giving little away, a slip of warmth'], ['xa cách, nói ít, lỡ lộ chút quan tâm']),
    sc('bình thản|thư giãn|thong thả|nhàn|rảnh|thoải mái', .98, 1, ['relaxed, easygoing, no agenda'], ['thoải mái, nói chuyện không đầu không cuối'])];
  const firstIn = (l, st, n = 1) => l.map(x => ({ x, at: st.search(x.rx) })).filter(y => y.at >= 0).sort((a, b) => a.at - b.at).slice(0, n).map(y => y.x);
  function readScene(state) {
    const st = String(state || '').normalize('NFC').toLowerCase().replace(/không (?:thể )?ngủ(?: được| nổi)?/g, 'mất ngủ').replace(/(?<!\p{L})(?:không|chưa|hết|đã hết|vừa rời|rời khỏi) (?:còn |bị )?[^,;.]*/gu, ' ').slice(0, 90); if (!st.trim()) return null;
    const body = firstIn(BODY, st, 2), place = firstIn(PLACE, st), mood = firstIn(MOOD, st), rain = /(?<!\p{L})mưa/u.test(st), wind = /(?<!\p{L})(?:gió (?:to|lớn|lộng)|bão|tuyết)/u.test(st);
    const bg = { ...(place[0]?.bg || {}) }, h = new Date().getHours(); if (place[0]?.night && (/đêm|tối|khuya/.test(st) || h >= 19 || h < 5)) { delete bg.birds; bg[place[0].night] = .4; } if (rain && !bg.rain) bg.rain = .45; if (wind && !bg.wind) bg.wind = .4; if (/im ắng|yên tĩnh|vắng/.test(st)) delete bg.crowd;
    return { body, place, mood, bg, alt: !!place[0]?.alt, fx: place[0]?.fx || [], bad: !!place[0]?.bad, hush: body.some(x => x.id === 'hush') || /lớp|thư viện|giảng đường/.test(st), slow: body.some(x => /sleepy|tired|drunk|sick/.test(x.id)) };
  }
  function wayOf(w) {
    if (!w || typeof w !== 'object') return null; let sp = { slow: .95, fast: 1.08 }[w.pace] || 1, rate = w.mine ? { low: .965, high: 1.035 }[w.pitch] || 1 : 1, vol = { soft: .9, loud: 1.1 }[w.volume] || 1; const s = readScene(w.state), hits = s ? [...s.body, ...s.place, ...s.mood] : [];
    for (const x of hits) { sp *= x.sp; vol *= x.vol; } sp = Math.min(1.14, Math.max(.88, sp)); vol = Math.min(1.2, Math.max(.68, vol));
    /* phát nhanh chậm để đổi cao độ thì tốc độ nói bù lại cho khớp */
    return hits.length || w.pace === 'slow' || w.pace === 'fast' || sp !== 1 ? { sp: Math.round(Math.min(1.4, Math.max(.7, sp / rate)) * 100) / 100, say: sp, rate, vol, scene: s, slow: w.pace === 'slow' || !!s?.slow, fast: w.pace === 'fast' && !s?.slow } : null;
  }
  /* Lời dặn cho từng câu. Câu đã có cảm xúc riêng thì hoàn cảnh chỉ góp phần thân thể và nơi chốn, không đè tâm trạng cũ lên. */
  function cueOf(way, text, lang) {
    if (!way) return ''; const s = way.scene, own = [...text.matchAll(/\[([^\]]+)\]/g)].some(m => !SOUND.test(m[1]) && !/^(?:long-)?break$/.test(m[1])), vi = (lang === 'vi' || (!lang && rxViet.test(text))) && (cfg.viCue || 'vi') === 'vi', seed = stageHash(text), out = [];
    const say = (x, k) => { const l = vi ? x.vi : x.en; return l[(seed + k) % l.length]; };
    if (s) { s.body.slice(0, own ? 1 : 2).forEach((x, i) => out.push(say(x, i))); if (s.mood[0] && !own) out.push(say(s.mood[0], 1)); if (s.place[0] && out.length < 2 && !(own && seed % 2)) out.push(say(s.place[0], 2)); }
    if (way.fast) out.push(vi ? 'nói nhanh' : 'speaking fast'); else if (way.slow && !s?.slow) out.push(vi ? 'thong thả' : 'unhurried'); return out.slice(0, 3).join(', ');
  }
  /* Nhanh chậm mà không đổi cao độ: cắt tiếng thành khung ngắn rồi ghép chồng ở chỗ khớp sóng nhất */
  function stretch(au, sp) {
    if (!sp || Math.abs(sp - 1) < .02 || au.duration < .09) return au; const sr = au.sampleRate, N = Math.round(sr * .04) & ~1, H = N / 2, tol = Math.round(sr * .009), x = au.getChannelData(0), n = x.length, len = Math.floor(n / sp), at = [];
    let prev = 0; for (let o = 0, k = 0; o < len; o += H, k++) {
      const want = Math.min(n - N, Math.max(0, Math.round(k * H * sp))); if (!k || n < N * 2) { at.push(prev = want); continue; }
      const ref = prev + H; let best = want, top = -Infinity; for (let c = Math.max(0, want - tol); c <= Math.min(n - N, want + tol); c += 6) { let e = 0, p = 1e-9; for (let i = 0; i < H; i += 6) { const a = x[ref + i] || 0, b = x[c + i]; e += a * b; p += b * b; } e /= Math.sqrt(p); if (e > top) { top = e; best = c; } } at.push(prev = best);
    }
    const out = ac.createBuffer(au.numberOfChannels, len, sr);
    for (let ch = 0; ch < au.numberOfChannels; ch++) { const a = au.getChannelData(ch), d = out.getChannelData(ch); at.forEach((p, k) => { const o = k * H; for (let i = 0; i < N && o + i < len; i++) { const w = i < H ? (k ? .5 - .5 * Math.cos(Math.PI * i / H) : 1) : .5 + .5 * Math.cos(Math.PI * (i - H) / H); d[o + i] += (a[p + i] || 0) * w; } }); }
    return out;
  }
  const native = v => isExt(v.id) || cfg.model !== FREE;                 // máy chủ tự đổi được tốc độ
  /* Khi gọi: giữ đúng chất giọng đã chọn. Bỏ các lời dặn làm giọng trầm, khàn, đục; giữ cảm xúc, nhịp, hơi thở, tiếng cười */
  const TIMBRE = /(?<![a-z])(?:low(?:er|ered|ering)?|deep(?:er|ly)?|husky|hoarse(?:ly)?|rasp(?:y|ing)|gravelly|rough|muffled|whisper(?:s|ed|ing)?|breathy|velvety|murmur(?:ing)?|mumbl(?:ing|ed)|flat|monotone|dull|hollow|heavy|dark|barely (?:audible|above|a whisper)|under (?:his|her|the|their)? ?breath|close to the (?:mic|ear)|very close|pitch drop\w*|voice drop\w*|dropp(?:ing|ed)|drawl|nasal|congested|pressed|growl\w*|half awake|drowsy|pillow)(?![a-z])/i;
  const LIGHT = [[/whisper|breath|murmur|mumbl|close to the/i, 'quietly, just for you'], [/hoarse|husky|rasp|gravel|rough|congest/i, 'voice a little worn'], [/flat|monotone|dull|hollow/i, 'restrained'], [/low|deep|dropp?|heavy|dark/i, 'quieter and calmer'], [/drowsy|half awake/i, 'sleepy']];
  const KEEPS = /whisper|murmur|mumbl|breath|half awake|drowsy|close to the/i;   // gọi lén, ngái ngủ thì những cách nói này là thật, giữ lại
  const trueVoice = (x, sc) => x.replace(/\[([^\]]+)\]\s*/g, (w, a) => { if (!TIMBRE.test(a) || (sc && (sc.hush || sc.slow) && KEEPS.test(a))) return w; const l = [...new Set(a.split(/,\s*/).map(p => (TIMBRE.test(p) ? LIGHT.find(y => y[0].test(p))?.[1] : p)).filter(Boolean))]; return l.length ? `[${l.join(', ')}] ` : ''; });
  const fluent = (x, sc) => { const more = sc && (sc.slow || sc.hush) ? 1 : 0; let dots = -more; let kept = -more; return x.replace(/\[(?:long-)?break\]\s*/g, (w, i, a) => (kept < 1 && /[^\s。！？!?.”"\]]\s*$/.test(a.slice(0, i)) && (++kept, true) ? '[break] ' : '')).replace(/…+|\.{3,}/g, (w, i, a) => { const end = !/[\p{L}\p{N}]/u.test(a.slice(i + w.length).replace(/^\s*\[[^\]]*\]/, '').slice(0, 2)); return end || dots++ < 1 ? '…' : /[\u3040-\u30ff\u4e00-\u9fff]/.test(a) ? '，' : ', '; }); };
  const inWay = (u, way, lang) => { const c = cueOf(way, u.text, lang); return c ? { ...u, text: br(c) + ' ' + u.text } : u; };
  /* Chia lời thành đoạn và xin giọng luôn. Không cắt giữa câu nào. */
  async function inBits(text, lang, v, srv, fast, keep) {
    if (await haveClip(keyOf(text, lang, v.id, srv))) return voiceSrc(text, lang, v, srv, keep);
    const ps = headFirst(text, lang), more = ps.slice(1).map(p => () => fishClip(p, lang, v.id, fast, srv)), one = voiceSrc(ps[0], lang, v, srv, keep), run = more.map(f => f()); run.forEach(p => p.catch(() => {}));
    return { ...await one, more: more.map((f, n) => async () => { for (let z = 0; ; z++) try { return await (z ? f() : run[n]); } catch (e) { if (z > 2 || [401, 402, 403, 404].includes(e.code)) throw e; await new Promise(q => setTimeout(q, 600 + 700 * z)); fishRest = 0; } }) };
  }
  function planOut(q, v, urgent) {
    const src = (Array.isArray(q.items) ? q.items : []).slice(0, 20), ls = actOut(src.map((x, i) => ({ ...spokenOf(x || {}, v), i })).filter(x => x.text), v, norm(q.name || '')), way = cfg.feel === false ? null : wayOf(q.way), o = { v, ls, way, at: Date.now() }; if (!ls.length || !useFish(v)) return o;
    const chop = !isExt(v.id) && !canFlow(), room = isCT(v.id) || isXS(v.id) ? 0 : isVN(v.id) ? 880 : ls[0].lang === 'zh' || ls[0].lang === 'ja' || ls[0].lang === 'ko' ? (chop ? 20 : q.tel ? 180 : 90) : chop ? 64 : q.tel ? 460 : 220, gs = []; for (const x of ls) { const g = gs[gs.length - 1]; if (g && g[0].lang === x.lang && g.reduce((n, y) => n + y.text.length, 0) + x.text.length <= room) g.push(x); else gs.push([x]); }
    if (!chop && q.tel && !q.queued && !isExt(v.id) && !pipeOk(v) && gs[0].length > 1) {
      const g = gs[0], size = l => l.reduce((n, y) => n + y.text.length, 0), all = size(g), least = Math.max(/zh|ja|ko/.test(g[0].lang) ? 8 : 26, all * .3); let k = 1; while (k < g.length && size(g.slice(0, k)) < least) k++;
      if (k < g.length) gs.splice(0, 1, g.slice(0, k), g.slice(k));
    }
    o.gs = gs; o.srv = way && native(v) ? way.sp : 1; const same = u => (q.tel ? { ...u, st: 0, rest: [], text: fluent(cfg.tone ? u.text : trueVoice(u.text, way?.scene), way?.scene) } : u); o.us = gs.map(g => inWay(same(joinOut(g, v)), way, g[0].lang)); if (isXS(v.id) && cfg.feel !== false) { const per = /^mm:/.test(v.id) ? mmPer(v) : ''; o.us.forEach((u, i) => { while (xCtx.size > 160) xCtx.delete(xCtx.keys().next().value); xCtx.set(u.text, per || !/^mm:/.test(v.id) ? { per, prev: gs.slice(Math.max(0, i - 2), i).map(g => g.map(x => bare(x.text)).join(' ').slice(0, 200)).filter(Boolean), nar: '' } : {}); }); } o.clips = o.us.map((u, i) => chop && headFirst(u.text, gs[i][0].lang).length > 1 ? inBits(u.text, gs[i][0].lang, v, o.srv, urgent || i === 0, q.keep || !q.tel) : !isExt(v.id) && (q.tel || flows(u)) ? voiceSrc(u.text, gs[i][0].lang, v, o.srv, q.keep || !q.tel) : fishClip(u.text, gs[i][0].lang, v.id, urgent && i === 0, o.srv).then(buf => ({ buf }))); o.clips.forEach(p => p.catch(() => {})); return o;
  }
  const plans = new Map(), one1 = (b, w) => (b.more ? [w.reduce((x, y) => x + y, 0)] : w);
  const lone = new Set();
  async function sayOut(q) {
    const out = (st, i = 0, msg = '', more = {}) => D.dispatchEvent(new CustomEvent('ggdoc:state', { detail: JSON.stringify({ id: q.id, st, i, msg, ...more }) }));
    stop(); const tk = token, v = voiceNamed(q.name, q.path), old = plans.get(q.id); plans.delete(q.id); sayId = q.id; yieldId = '';
    const plan = old && old.v?.id === v?.id && Date.now() - old.at < 12e4 ? old : planOut(q, v, true), { ls, way, gs, us, clips, srv } = plan;
    if (!ls.length) return out('error', 0, 'Không có lời thoại nào để đọc.'); telNow = !!q.tel; out('load'); const T0 = Date.now(), info = { ms: 0, gaps: 0, live: false }; if (plan === old && !q.now) { await new Promise(z => setTimeout(z, way?.slow ? 300 : way?.fast ? 40 : 120)); if (tk !== token) return out('stop'); }
    try {
      let msg = '', left = ls;
      if (useFish(v)) {
        setState('load');
        const FINAL = [-1, -6, -7, 400, 401, 402, 403, 404], again = async k => {
          for (let n = 0, t0 = Date.now(); ; n++) try { return await (n ? voiceSrc(us[k].text, gs[k][0].lang, v, srv) : clips[k]); } catch (e) {
            if (tk !== token || FINAL.includes(e.code) || n > 3 || Date.now() - t0 > 15000) throw e; await new Promise(z => setTimeout(z, e.code === 429 ? 2500 : 500 + 600 * n)); if (tk !== token) throw e; fishRest = 0; clips[k] = null;
          }
        };
        for (let k = 0; k < gs.length; k++) {
          let b; try { b = await again(k); } catch (e) { if (tk !== token) return; msg = e.message || 'Fish đang bận.'; break; } if (tk !== token) return;
          { let did = false; const first = gs[k][0].i; onBegin = () => { onBegin = null; if (did || tk !== token) return; did = true; setState('play'); out('play', first); }; } if (!k) info.ms = Date.now() - T0; if (b.pipe) { if (!k && b.pipe.first) info.fish = b.pipe.first - b.pipe.at; info.live = true; try { info.gaps += await playPipe(b.pipe, tk, one1(b, us[k].w), n => out('play', gs[k][n].i), way, gs[k][0].lang); } catch (e) {
            if (tk !== token) return; if (e.code === -3) throw e; const enough = b.pipe.n / b.pipe.sr > us[k].w.reduce((x, y) => x + y, 0) / (/zh|ja|ko/.test(gs[k][0].lang) ? 4.6 : 14) * (b.more ? .1 : .6);
            if (!enough) { pipes.delete(b.pipe.k); fishRest = 0; let z = null; try { z = await fishClip(us[k].text, gs[k][0].lang, v.id, true, srv); } catch (f) { msg = f.message; } if (tk !== token) return; if (z) await playBuf(z, tk, us[k].w, 0, n => out('play', gs[k][n].i), 0, [], way, 1); else break; }
          } } else await playBuf(b.buf, tk, one1(b, us[k].w), 0, n => out('play', gs[k][n].i), isXS(v.id) ? 0 : us[k].st, b.more || isXS(v.id) ? [] : us[k].rest, way, q.tel ? 1 : way && srv === 1 ? way.sp : 1); if (tk !== token) return;
          if (b.more && yieldId !== q.id) { if (gs[k].length > 1) out('play', gs[k][gs[k].length - 1].i); for (const f of b.more) { if (yieldId === q.id) break; let z = null; try { z = await f(); } catch (e) { msg = e.message || ''; } if (tk !== token) return; if (z) await playBuf(z, tk, null, 0, null, 0, [], way, q.tel ? 1 : way && srv === 1 ? way.sp : 1); if (tk !== token) return; } } if (yieldId === q.id) { left = []; break; } left = ls.slice(ls.indexOf(gs[k][gs[k].length - 1]) + 1); if (left.length) await new Promise(z => setTimeout(z, us[k].st > 1 ? 650 : way?.fast ? 60 : way?.slow ? 520 : 260));
        }
      }
      // Char đã có giọng riêng: thà hiện chữ và nói rõ lý do, không đổi sang giọng máy giữa cuộc gọi
      if (q.tel && useFish(v) && left.length) { out('error', left[0].i, msg + ' Câu này chỉ hiện chữ.'); return; }
      if (q.tel && !v && ls.length && !lone.has(q.name)) { lone.add(q.name); msg = `Chưa thấy giọng của ${q.name}, đang dùng giọng máy. Mở Thông tin, Chọn giọng để gắn.`; } else if (q.tel && needKey(v) && !lone.has('key')) { lone.add('key'); msg = `Chưa nối ${srcOf(v.id)} nên đang dùng giọng máy.`; }
      for (const x of left) { if (tk !== token) return; if (yieldId === q.id) break; setState('play'); out('play', x.i, msg); msg = ''; const pf = phoneFeel(x.cues.join()); await playPhone(x.text, x.lang, tk, way ? [pf[0] * way.say, Math.min(1.6, Math.max(.6, pf[1] * way.rate ** 3)), Math.min(1, pf[2] * way.vol)] : pf); await new Promise(z => setTimeout(z, way?.fast ? 60 : way?.slow ? 480 : 250)); }
      if (tk === token) out('done', 0, '', info);
    } catch (e) { if (tk === token) out('error', 0, e.message || 'Không phát được.'); }
    finally { if (tk === token) { telNow = false; setState('idle'); } else out('stop'); }
  }
  const heed = (n, f) => D.addEventListener(n, e => { let q; try { q = JSON.parse(e.detail); } catch { return; } if (q && typeof q === 'object') { if (/say|warm|soon/.test(n)) talkAt = Date.now(); f(q); } });
  heed('ggdoc:who', q => {
    const n = norm(String(q.name || '')).slice(0, 60), x = n && readType(String(q.text || '').normalize('NFC').slice(0, 12000)); if (!x || JSON.stringify(guests[n]?.t) === JSON.stringify(x.t)) return;
    guests = { ...load('guests', {}), [n]: { ...x, at: Date.now() } }; const ks = Object.keys(guests); if (ks.length > 80) delete guests[ks.sort((a, b) => guests[a].at - guests[b].at)[0]]; save('guests', guests);
  });
  // Tool Chat & Call hỏi char nói tiếng gì
  heed('ggdoc:ask', q => { const v = voiceNamed(q.name, q.path); if (v) D.dispatchEvent(new CustomEvent('ggdoc:info', { detail: JSON.stringify({ name: q.name, lang: v.lang || '' }) })); });
  let poked = 0; heed('ggdoc:soon', () => { if (!key || Date.now() - poked < 2e4 || Date.now() < fishRest) return; poked = Date.now(); get('https://api.fish.audio/model?page_size=1&page_number=1', { Authorization: 'Bearer ' + key }, 'json').catch(() => {}); });
  heed('ggdoc:yield', q => { if (q.id && q.id === sayId) { yieldId = sayId; yieldNow?.(); } });
  heed('ggdoc:say', q => { if (typeof q.id === 'string') sayOut(q); });
  // Tạo sẵn câu bắt máy trong lúc còn đổ chuông
  heed('ggdoc:warm', q => {
    const v = voiceNamed(q.name, q.path); if (!useFish(v) || (q.tag && isExt(v.id))) return;
    if (q.msg) { if (isExt(v.id) || Date.now() < fishRest) return; const was = mood; mood = { ...mood }; try { planOut({ ...q, tel: false, keep: true }, v, false); } catch {} mood = was; return; }   // tin ghi âm vừa tới: tạo sẵn trước khi bạn chạm
    if (q.id) { const o = planOut({ ...q, queued: true }, v, true); plans.set(q.id, o); if (q.tag && o.clips?.[0]) o.clips[0].then(() => D.dispatchEvent(new CustomEvent('ggdoc:state', { detail: JSON.stringify({ id: q.tag, st: 'ready' }) })), () => {}); while (plans.size > 12) plans.delete(plans.keys().next().value); return; }   // câu xếp hàng sau câu đang nói
    const keep = mood; mood = { ...mood }; try { planOut({ ...q, tel: true, keep: q.tag || true, items: (Array.isArray(q.items) ? q.items : []).slice(0, q.all ? 4 : 2) }, v, true); } catch {} mood = keep;
  });
  heed('ggdoc:stop', () => { if (!Q && (busy() || telNow)) stop(); });
  // Mở trang chọn giọng của đúng nhân vật
  heed('ggdoc:voice', q => { const n = tidy(String(q.name || '')).slice(0, 40), i = voices().findIndex(v => v.names.some(x => norm(x) === norm(n))); openSheet(); startDraft(i); if (i < 0) draft.names = n; renderSheet(); });
  D.documentElement.setAttribute('data-ggdoc', '2.69.0.1');

  theme(); place(); setState('idle'); for (const ms of [1500, 4000, 9000]) setTimeout(dodge, ms); setInterval(theme, 5000);
  try { GM_registerMenuCommand('Mở Đọc Thoại', () => openSheet()); GM_registerMenuCommand('Đưa nút về chỗ cũ', () => { cfg.side = 'right'; cfg.y = .27; save('cfg', cfg); place(); orb.hidden = false; toast('Nút đang ở mép phải màn hình.'); }); } catch {}
})();
}
/* Riêng bản iPhone/iPad: tool hỏng lúc khởi động thì hiện lý do, nút bị trang gỡ đi thì gắn lại */
(() => {
  const NAME = 'Tool Voice Char', ID = 'ggdoc-root';
  const tell = (m, soft) => { const d = document.createElement('div'), t = NAME + (soft ? ' chưa chạy đủ: ' : ' không chạy được: ') + m + '. Chụp màn hình này gửi người làm tool. Chạm để đóng.'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;z-index:2147483647;left:12px;right:12px;bottom:90px;padding:12px 14px;border-radius:14px;background:#2a2023;color:#ffe3e0;font:15px/1.45 system-ui,sans-serif;overflow-wrap:anywhere'; d.textContent = t; d.addEventListener('click', () => d.remove()); (document.body || document.documentElement).append(d); };
  const fn = f => typeof f === 'function', getV = typeof GM_getValue === 'function' ? GM_getValue : null, setV = typeof GM_setValue === 'function' ? GM_setValue : null, G = typeof GM === 'object' && GM ? GM : {};
  const xhr = typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : fn(G.xmlHttpRequest) ? d => { const p = G.xmlHttpRequest(d); if (p && fn(p.catch)) p.catch(() => {}); return { abort: () => { try { p.abort(); } catch {} } }; } : undefined;
  const run = (g, s) => {
    try { start(g, s, xhr); } catch (e) { tell((e && e.message) || String(e)); console.error(NAME, e); return; }
    const host = document.getElementById(ID); if (!host) { if (self === top) tell('không tạo được nút'); return; }
    setInterval(() => { if (!host.isConnected && document.body) document.body.append(host); }, 3000);
  };
  /* App Userscripts chỉ có GM.getValue bất đồng bộ: nạp hết dữ liệu ra trước rồi mới chạy tool */
  const store = async () => {
    const box = new Map(), wrote = new Map(); let n = 0;
    const pull = async () => { const at = ++n, ks = await G.listValues(), vs = await Promise.all(ks.map(k => G.getValue(k))); ks.forEach((k, i) => { if (!((wrote.get(k) || 0) >= at)) box.set(k, vs[i]); }); };
    const set = (k, v) => { box.set(k, v); wrote.set(k, n); Promise.resolve(G.setValue(k, v)).catch(e => console.warn(NAME, 'chưa lưu được', k, e)); };
    await pull();
    /* Bản trước lưu nhờ trong bộ nhớ của trang: chuyển sang kho riêng, kho đã có thì giữ */
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('ggdoc_') && !k.startsWith('ggdoc_keep_')) { const x = k.slice(6); if (!box.has(x)) set(x, localStorage.getItem(k)); } } catch {}
    /* Quay lại từ tab Fish thì đọc lại, để thấy khóa hoặc giọng vừa lấy */
    const back = () => { if (!document.hidden) pull().catch(() => {}); }; document.addEventListener('visibilitychange', back); window.addEventListener('pageshow', back);
    return { get: k => box.get(k), set };
  };
  if (getV && setV) return run(getV, setV);
  if (fn(G.getValue) && fn(G.setValue) && fn(G.listValues)) {
    Promise.race([store(), new Promise((_, no) => setTimeout(() => no(new Error('kho riêng không trả lời')), 6000))]).then(b => run(b.get, b.set), e => { console.warn(NAME, e); run(); });
    return;
  }
  run();
})();
