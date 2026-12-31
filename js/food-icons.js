/* Ícones dos alimentos e das refeições, no mesmo traço dos ícones de Registrar. */
(() => {
  const FE = window.FE, dot = 'stroke-width="4"';
  const I = {
    arroz: '<path class="f" d="M5 24h38a18 16 0 01-12 16H17A18 16 0 015 24z"/><path class="s n" d="M10 23a14 11 0 0128 0z"/><path d="M15 12l2-3M24 9l1-3M32 12l-1-3" opacity=".8"/>',
    feijao: '<path class="f" d="M14 8c8-3 14 3 12 10-1 4-5 4-6 8-1 5-8 6-11 1C4 19 7 11 14 8z"/><path class="s" d="M33 21c6-2 11 3 9 9-1 4-4 4-5 7-1 4-7 4-9 0-3-6-1-14 5-16z"/>',
    frango: '<path class="f" d="M41 17c2 10-6 17-15 17-4 0-7-1-9 1l-4 4a4 4 0 11-6-1 4 4 0 111-6l4-4c2-2 1-5 1-9C13 10 20 5 28 6c7 1 12 5 13 11z"/><path d="M27 12c5 0 8 3 9 7" opacity=".75"/>',
    bife: '<path class="f" d="M12 12c8-6 22-6 27 2 5 9-2 14-8 16-5 2-6 8-13 8C9 38 4 31 5 24c1-5 3-9 7-12z"/><circle class="s" cx="17" cy="21" r="4.500"/><path d="M28 16c4 0 6 2 6 5" opacity=".75"/>',
    moida: '<path class="f" d="M5 26h38a18 14 0 01-12 14H17A18 14 0 015 26z"/><circle class="s" cx="16" cy="20" r="4"/><circle class="s" cx="25" cy="16" r="4.500"/><circle class="s" cx="33" cy="21" r="3.500"/>',
    ovo: '<path class="f" d="M24 5c8 0 14 12 14 21a14 14 0 01-28 0C10 17 16 5 24 5z"/><circle class="s" cx="24" cy="28" r="6"/>',
    ovofrito: '<path class="f" d="M22 8c7-2 10 4 14 7 6 4 7 12 1 16-4 3-7 8-14 8-6 0-7-5-11-8-6-4-6-12-1-16 3-3 5-6 11-7z"/><circle class="s" cx="24" cy="23" r="6.500"/>',
    salada: '<path class="f" d="M40 7C22 6 8 14 8 28c0 6 4 11 10 11C33 39 41 25 40 7z"/><path d="M7 42c6-12 14-20 24-26M18 29l-1-8M25 22l-1-7M18 30l8 1"/>',
    legume: '<path class="f" d="M30 18c7 6-6 16-23 23C14 24 23 11 30 18z"/><path d="M30 18c0-5 2-9 6-12M30 18c5 0 9-2 12-6M20 25l4 4M16 32l3 3"/>',
    tomate: '<path class="f" d="M24 14c10-4 18 2 18 12S34 42 24 42 6 36 6 26s8-16 18-12z"/><path d="M24 14l-6-4M24 14l7-4M24 14V7M24 14l-4 5M24 14l4 5"/>',
    massa: '<path class="f" d="M5 25h38a18 15 0 01-12 15H17A18 15 0 015 25z"/><path d="M11 25c0-6 4-9 7-9s5 3 5 9M19 25c0-7 4-10 8-10s8 4 8 10M30 13l8-9M35 15l7-8"/>',
    batata: `<path class="f" d="M12 14c6-7 17-7 23 0 6 8 7 18 0 23-6 4-16 4-22 0C5 31 6 21 12 14z"/><path d="M17 20h.010M29 17h.010M24 28h.010M33 28h.010M16 31h.010" ${dot}/>`,
    fritas: '<path d="M14 20V8M20 21V5M27 21V5M34 20V9"/><path class="f" d="M9 19c9 5 21 5 30 0l-3 20a4 4 0 01-4 3H16a4 4 0 01-4-3z"/>',
    pao: '<path class="f" d="M8 31C4 25 14 12 24 9c10-2 19 4 16 12-4 9-18 17-25 17-4 0-6-3-7-7z"/><path d="M17 19l4 6M24 15l4 6M31 12l3 6"/>',
    sanduiche: '<path class="f" d="M7 19C7 10 15 7 24 7s17 3 17 12z"/><path d="M6 26c4-3 6 3 10 0s6 3 10 0 6 3 10 0 4 1 6 0"/><path class="s" d="M7 33h34v3a5 5 0 01-5 5H12a5 5 0 01-5-5z"/>',
    queijo: '<path class="f" d="M5 24L30 9c7 1 12 7 13 15v14H5z"/><path d="M5 24h38"/><circle class="s" cx="16" cy="31" r="3"/><circle class="s" cx="30" cy="32" r="2.500"/>',
    leite: '<path class="f" d="M18 5h12v8l5 8v18a4 4 0 01-4 4H17a4 4 0 01-4-4V21l5-8z"/><path class="s n" d="M13 27h22v12a4 4 0 01-4 4H17a4 4 0 01-4-4z"/><path d="M18 13h12"/>',
    iogurte: '<path class="f" d="M12 16h24l-3 23a4 4 0 01-4 3H19a4 4 0 01-4-3z"/><path class="s" d="M9 10h30v6H9z"/><path d="M19 27c3-2 7 2 10 0" opacity=".8"/>',
    cafe: '<path class="f" d="M7 19h27v12a9 9 0 01-9 9h-9a9 9 0 01-9-9z"/><path d="M34 22h3a5 5 0 010 11h-3"/><path d="M16 13c-2-3 2-4 0-7M25 13c-2-3 2-4 0-7" opacity=".75"/>',
    banana: '<path class="f" d="M35 5l4 3c3 16-5 33-25 33-5 0-8-2-9-5 14-1 25-10 28-27z"/><path d="M13 37c14-1 21-10 23-21" opacity=".75"/>',
    fruta: '<path class="f" d="M24 15c4-4 16-4 16 9 0 9-6 18-11 18-2 0-3-1-5-1s-3 1-5 1C14 42 8 33 8 24c0-13 12-13 16-9z"/><path d="M24 15c0-5 2-8 6-10"/>',
    peixe: `<path class="f" d="M5 24c7-11 21-13 30-3l8-7c-2 6-2 14 0 20l-8-7C26 37 12 35 5 24z"/><path d="M14 22h.010" ${dot}/><path d="M22 17c3 4 3 10 0 14" opacity=".75"/>`,
    pizza: '<path class="f" d="M6 13C17 5 31 5 42 13L24 43z"/><path d="M9 18c9-6 21-6 30 0"/><circle class="s" cx="20" cy="24" r="2.600"/><circle class="s" cx="28" cy="25" r="2.600"/><circle class="s" cx="24" cy="33" r="2"/>',
    salgado: `<path class="f" d="M24 5c2 7 15 16 15 26 0 7-7 12-15 12S9 38 9 31C9 21 22 12 24 5z"/><path d="M18 30h.010M27 26h.010M30 34h.010M22 37h.010" ${dot}/>`,
    doce: '<path class="f" d="M6 24L32 10c6 2 10 7 10 14v15H6z"/><path d="M6 24h36M6 32h36"/><circle class="s" cx="33" cy="7" r="3"/>',
    chocolate: '<path class="f" d="M12 6h24a3 3 0 013 3v30a3 3 0 01-3 3H12a3 3 0 01-3-3V9a3 3 0 013-3z"/><path d="M24 6v36M9 18h30M9 30h30"/>',
    sorvete: '<path class="f" d="M13 22l11 21 11-21z"/><path class="s" d="M11 22a13 13 0 0126 0z"/>',
    copo: '<path class="f" d="M11 14h26l-3 26a4 4 0 01-4 3H18a4 4 0 01-4-3z"/><path class="s n" d="M12.500 25h23l-2 15a4 4 0 01-3.500 3H18a4 4 0 01-3.500-3z"/><path d="M26 14l3-9h6"/>',
    cerveja: '<path class="f" d="M9 16h24v23a4 4 0 01-4 4H13a4 4 0 01-4-4z"/><path d="M33 21h4a4 4 0 014 4v7a4 4 0 01-4 4h-4M17 24v11M25 24v11"/><path class="s" d="M9 16c-3-7 5-9 8-6 3-5 10-4 11 0 5-1 7 3 5 6z"/>',
    shaker: '<path class="f" d="M13 16h22l-2 23a4 4 0 01-4 4H19a4 4 0 01-4-4z"/><path class="s" d="M11 10h26v6H11z"/><path d="M19 10V5h8M20 26h8M21 33h6"/>',
    castanha: '<path class="s" d="M9 19c0-7 6-12 15-12s15 5 15 12z"/><path class="f" d="M11 19h26c0 10-6 17-13 23-7-6-13-13-13-23z"/>',
    cereal: '<path d="M24 43V14"/><path class="f" d="M24 14c-4-3-4-7 0-10 4 3 4 7 0 10zM24 24c-6 0-9-3-9-8 6 0 9 3 9 8zM24 24c6 0 9-3 9-8-6 0-9 3-9 8zM24 34c-6 0-9-3-9-8 6 0 9 3 9 8zM24 34c6 0 9-3 9-8-6 0-9 3-9 8z"/>',
    tapioca: '<path class="f" d="M5 32a19 19 0 0138 0z"/><path class="s" d="M5 32h38v4H5z"/><path d="M14 26c2-5 6-8 11-8" opacity=".75"/>',
    sopa: '<path class="f" d="M5 23h38a19 17 0 01-13 17H18A19 17 0 015 23z"/><path d="M17 16c-2-3 2-4 0-8M24 16c-2-3 2-4 0-8M31 16c-2-3 2-4 0-8" opacity=".8"/>',
    oleo: '<path class="f" d="M19 5h10v8c5 3 6 7 6 12v14a4 4 0 01-4 4H17a4 4 0 01-4-4V25c0-5 1-9 6-12z"/><path d="M13 27h22M19 11h10"/>',
    linguica: '<path class="f" d="M9 31C7 18 18 8 32 9c8 1 9 11 1 12-7 0-11 4-11 10 0 9-12 9-13 0z"/><path d="M18 17l3 3M27 11l1 5M11 26l5 1" opacity=".75"/>',
    sushi: '<ellipse class="f" cx="24" cy="16" rx="16" ry="9"/><path class="f" d="M8 16v15c0 5 7 9 16 9s16-4 16-9V16"/><ellipse class="s" cx="24" cy="16" rx="6" ry="3.500"/>',
    prato: '<circle class="f" cx="24" cy="24" r="18"/><circle class="s n" cx="24" cy="24" r="9"/>',
    lua: '<path class="f" d="M38 30A17 17 0 1119 9a13.500 13.500 0 0019 21z"/><path d="M31 9v7M27.500 12.500h7"/>',
    sol: '<path class="f" d="M12 32a12 12 0 0124 0z"/><path d="M4 32h40M12 39h24M24 8v6M9 15l4 4M39 15l-4 4"/>',
  };
  /* primeira regra que combina com o nome */
  const R = [[/ovos? (frito|mexido)|omelete/, 'ovofrito', 'y'], [/pao com|misto|sanduiche|hamburguer completo|cachorro/, 'sanduiche', 'a'], [/arroz|marmita|cuscuz com/, 'arroz', 'a'], [/tapioca|crepioca|panqueca|cuscuz/, 'tapioca', 'a'], [/feijao|feijoada|lentilha/, 'feijao', 'r'], [/frango|galinha|peru/, 'frango', 'o', /coxinha|empada|torta|estrogonofe|salpicao|linguica/], [/moida|estrogonofe|escondidinho/, 'moida', 'r'], [/linguica|salame|mortadela|presunto|salsicha/, 'linguica', 'r'], [/hamburguer/, 'sanduiche', 'a'], [/carne|bife|patinho|file|picanha|alcatra|costela|lombo|bisteca|figado|torresmo/, 'bife', 'r', /pastel|esfirra|pescad|merluza/], [/peixe|tilapia|salmao|atum|sardinha|merluza|pescada|camarao/, 'peixe', 'b'], [/sushi/, 'sushi', 'b'], [/ovo/, 'ovo', 'y'], [/coxinha|empada|pastel|quibe|esfirra|acaraje|torta salgada|pao de queijo|salpicao/, 'salgado', 'a'], [/batata frita|chips|mandioca frita|salgadinho/, 'fritas', 'y'], [/batata|mandioca|mandioquinha|pure/, 'batata', 'a'], [/macarrao|nhoque|lasanha|yakisoba/, 'massa', 'a'], [/pizza/, 'pizza', 'o'], [/tomate/, 'tomate', 'r'], [/cenoura|abobora|abobrinha|legumes|beterraba|berinjela|chuchu|vagem|pepino|milho-verde/, 'legume', 'o', /sopa/], [/sopa|caldo|mingau|canjica/, 'sopa', 'o'], [/salada de frutas|acai/, 'fruta', 'p'], [/salada|alface|agrio|agriao|rucula|couve|espinafre|repolho|brocolis|cebola/, 'salada', 'g'], [/whey|creatina|proteica|vitamina/, 'shaker', 'v'], [/barra de proteina|chocolate|brownie|brigadeiro|achocolatado em/, 'chocolate', 'p'], [/^cafe|^cha\b/, 'cafe', 'a'], [/bolo|pao de mel|pudim|doce de|pacoca|condensado|acucar|mel$/, 'doce', 'p'], [/sorvete/, 'sorvete', 'p'], [/^pao|torrada|biscoito/, 'pao', 'a'], [/queijo|mucarela|ricota|requeijao|tofu/, 'queijo', 'y'], [/iogurte/, 'iogurte', 'v'], [/leite$|leite (integral|desnatado)|achocolatado/, 'leite', 'b'], [/cerveja/, 'cerveja', 'y'], [/suco|refrigerante|agua/, 'copo', 'b'], [/banana/, 'banana', 'y'], [/castanha|nozes|amendoim|linhaca/, 'castanha', 'a'], [/aveia|granola|cereal|pipoca|farofa/, 'cereal', 'a'], [/azeite|oleo|manteiga|margarina|maionese|creme/, 'oleo', 'y']];
  const BY = { F: ['fruta', 'p'], V: ['salada', 'g'], P: ['bife', 'r'], L: ['leite', 'b'], D: ['doce', 'p'], C: ['cereal', 'a'], G: ['oleo', 'y'], B: ['copo', 'b'] };
  const memo = new Map();
  const of = (name, f) => { const k = name + '|' + ((f && f.g) || []).join(''); if (!memo.has(k)) { const n = FE.food.norm(name), r = R.find(([re, , , no]) => re.test(n) && !(no && no.test(n))); memo.set(k, r ? [r[1], r[2]] : (f && f.g && f.g.length && BY[f.g[0]]) || ['prato', 'a']); } return memo.get(k); };
  const svg = (n, s = 28) => `<svg class="bi" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${I[n]}</svg>`;
  const tile = (name, f, s = 26, cls = '') => { const [i, c] = of(name, f); return `<i class="fi c-${c} ${cls}">${svg(i, s)}</i>`; };
  const CAT = { 'Café da manhã': ['cafe', 'Café', 'a'], 'Lanche da manhã': ['fruta', 'Lanche', 'g'], 'Almoço': ['arroz', 'Almoço', 'o'], 'Lanche da tarde': ['sanduiche', 'Lanche da tarde', 'a'], 'Jantar': ['sopa', 'Jantar', 'r'], 'Ceia': ['lua', 'Ceia', 'v'], 'Refeição livre': ['pizza', 'Livre', 'p'], 'Outra': ['prato', 'Outra', 'b'] };
  const cat = (c, s = 26) => { const [i, , k] = CAT[c] || CAT.Outra; return `<i class="fi c-${k}">${svg(i, s)}</i>`; };
  FE.fico = { tile, cat, CAT, of, svg, names: Object.keys(I) };
})();
