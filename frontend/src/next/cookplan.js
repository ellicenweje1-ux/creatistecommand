/* A batch cook morning, written from that day's invoices the way Ellice writes it in her notes: a timed running order for
   every client together (starches and roasting first, mac and veg, bases and sauces counted, mince and seafood, the proteins
   at 7:30 counted small + large, then pack up at 9), and one pack list per client in her S / L shorthand. */

const SIZE_S = /\b(32\s?oz|17\s?oz(\s+foil\s+pack)?|small)\b/i
const SIZE_L = /\b(58\s?oz|23\s?oz(\s+foil\s+pack)?|large)\b/i
export const sizeOf = (d) => (SIZE_L.test(d) ? 'L' : SIZE_S.test(d) ? 'S' : '')
export const baseOf = (d) => String(d || '').split('|').pop()
  .replace(/\s*\(?\s*\d{2}\s?oz(\s+foil\s+pack)?\s*\)?\s*$/i, '')
  .replace(/^\s*(s|l|small|large)\s+/i, '')
  .replace(/\s*·\s*per\s+\w+\s*$/i, '')
  .trim()

const SHORT = {
  'creamy red potato mash': 'Creamy mash', 'fragrant coconut white rice': 'Coconut rice', 'garlic & herb prawns': 'Garlic prawns',
  'mac & cheese': 'Mac', 'roast cubed sweet potato': 'Sweet potato', 'whole roasted sweet potato': 'Whole sweet potato',
  'asparagus & tenderstem broccoli': 'Asparagus & tenderstem', 'tomato & red pepper bulgur': 'Bulgur', 'sweet potato & halloumi hash': 'Halloumi hash',
}
export const shortOf = (base) => SHORT[base.toLowerCase()] || base

// [block, step]: a = starches & roasting, m = mac & veg, b = bases & sauces (counted), c = mince & seafood, p = proteins (counted at 7:30)
const COOK = {
  'chicken pasta': [['a', 'Boil pasta'], ['b', 'Pasta base & season corn'], ['p', 'Boneless sweet chilli chicken, for the pasta']],
  'prawn pasta': [['a', 'Boil pasta'], ['b', 'Pasta base & season corn'], ['c', 'Cook prawns']],
  'sausage pasta': [['a', 'Boil pasta'], ['b', 'Pasta base & season corn'], ['c', 'Cook sausage']],
  'creamy alfredo pasta': [['a', 'Boil pasta'], ['b', 'Alfredo sauce']],
  'tuna pasta salad': [['a', 'Boil pasta'], ['b', 'Tuna mix']],
  'fragrant coconut white rice': [['a', 'Rice on']], 'seasoned rice': [['a', 'Rice on']], 'rice & peas': [['a', 'Rice & peas on']],
  'tomato & red pepper bulgur': [['a', 'Bulgur on']], 'creamy red potato mash': [['a', 'Steam potatoes']],
  'roast cubed sweet potato': [['a', 'Roast sweet potato']], 'whole roasted sweet potato': [['a', 'Roast sweet potato']],
  'baked plantain': [['a', 'Roast plantain']], 'sweet potato & halloumi hash': [['a', 'Roast sweet potato'], ['m', 'Halloumi hash']],
  'boiled eggs': [['a', 'Boil eggs']], 'mac & cheese': [['m', 'Mac & cheese']], 'honey glazed carrots': [['m', 'Glaze carrots']],
  'steamed mixed veg': [['m', 'Steam veg']], 'asparagus & tenderstem broccoli': [['m', 'Asparagus & tenderstem']],
  'sweetcorn cobettes': [['m', 'Sweetcorn']], 'mixed salad with avocado': [['m', 'Salad & avocado']], 'beetroot': [['m', 'Beetroot']],
  'ginger soy beef': [['c', 'Cook mince']], 'beef mince': [['c', 'Cook mince']], 'garlic & herb prawns': [['c', 'Cook prawns']],
  'turkey meatballs': [['c', 'Turkey meatballs']], 'lamb koftas': [['c', 'Lamb koftas']], 'tuna fishcakes': [['c', 'Tuna fishcakes']],
  'garlic white sauce': [['b', 'Garlic white sauce']], 'sweet chilli bbq sauce': [['b', 'Sweet chilli BBQ sauce']],
  'hot honey dressing': [['b', 'Hot honey dressing']], 'balsamic & honey dressing': [['b', 'Balsamic & honey dressing']],
}
const PROTEIN_WORDS = /\b(chicken|jerk|teriyaki|salmon|wings?|drums?|drumsticks?|thighs?|basa|steak|lamb chops?|fish)\b/i

/* What a dish asks of the cook morning, from the table above or, for her own dishes, from its words. */
export function stepsFor(base) {
  const k = base.toLowerCase()
  if (COOK[k]) return COOK[k]
  if (/pasta/.test(k)) return [['a', 'Boil pasta'], ['b', 'Pasta base & season corn']]
  if (/sweet potato/.test(k)) return [['a', 'Roast sweet potato']]
  if (/rice/.test(k)) return [['a', 'Rice on']]
  if (/bulgur|couscous|quinoa/.test(k)) return [['a', `${base} on`]]
  if (/potato|mash/.test(k)) return [['a', 'Steam potatoes']]
  if (/plantain/.test(k)) return [['a', 'Roast plantain']]
  if (/\begg/.test(k)) return [['a', 'Boil eggs']]
  if (/\bmac\b|macaroni/.test(k)) return [['m', 'Mac & cheese']]
  if (/veg|broccoli|carrot|corn|asparagus|salad|beetroot|greens|cabbage|beans/.test(k)) return [['m', base]]
  if (/mince|beef|bolognese/.test(k)) return [['c', 'Cook mince']]
  if (/prawn|shrimp/.test(k)) return [['c', 'Cook prawns']]
  if (/sausage/.test(k)) return [['c', 'Cook sausage']]
  if (/sauce|dressing|dip|gravy/.test(k)) return [['b', base]]
  if (PROTEIN_WORDS.test(k)) return [['p', null]]
  return [['m', base]]
}

const ORDER = ['Boil pasta', 'Rice on', 'Rice & peas on', 'Bulgur on', 'Boil eggs', 'Steam potatoes', 'Roast sweet potato', 'Roast plantain',
  'Mac & cheese', 'Halloumi hash', 'Glaze carrots', 'Steam veg', 'Cook mince', 'Cook prawns', 'Cook sausage']
const rank = (p) => { const i = ORDER.indexOf(p); return i < 0 ? 99 : i }
const MERGE = ['Cook', 'Roast', 'Steam', 'Boil']
function mergeSame(ps) { // "Cook mince" + "Cook prawns" -> "Cook mince & prawns"
  const out = []
  ps.forEach((p) => {
    const [w, ...rest] = p.split(' ')
    const hit = MERGE.includes(w) && out.find((o) => o.w === w)
    if (hit) hit.rest.push(rest.join(' ')); else out.push({ w, rest: [rest.join(' ')] })
  })
  return out.map((o) => `${o.w} ${o.rest.join(' & ')}`.trim())
}
const countText = (c) => [c.S ? `${c.S} small` : '', c.L ? `${c.L} large` : ''].filter(Boolean).join(' + ')

/* jobs = [{id, who, lines: [{description, qty, unit_price}]}] → [{key, time} | {key, text}] */
export function runningOrder(jobs) {
  const bl = { a: [], m: [], b: {}, c: [], p: {} }
  jobs.forEach((j) => (j.lines || []).forEach((l) => {
    if (!(Number(l.unit_price) > 0)) return
    const base = baseOf(l.description)
    if (!base) return
    const size = sizeOf(l.description) || 'S'
    const q = Math.max(1, Math.round(Number(l.qty) || 1))
    stepsFor(base).forEach(([k, phrase]) => {
      if (k === 'b' || k === 'p') {
        const key = phrase || base
        bl[k][key] = bl[k][key] || { S: 0, L: 0 }
        bl[k][key][size] += q
      } else if (!bl[k].includes(phrase)) bl[k].push(phrase)
    })
  }))
  const lines = []
  if (!jobs.length) return lines
  const join = (arr) => mergeSame(arr.slice().sort((x, y) => rank(x) - rank(y))).join(' · ')
  lines.push({ key: 't530', time: '5:30' }, { key: 'w', text: 'Wash & set up' })
  if (bl.a.length) lines.push({ key: 'a', text: join(bl.a) })
  if (bl.m.length) lines.push({ key: 'm', text: join(bl.m) })
  Object.entries(bl.b).forEach(([p, c]) => lines.push({ key: `b:${p}`, text: `${p} · ${countText(c)}` }))
  if (bl.c.length) lines.push({ key: 'c', text: join(bl.c) })
  const prot = Object.entries(bl.p)
  if (prot.length) {
    lines.push({ key: 't730', time: '7:30' })
    prot.forEach(([p, c]) => lines.push({ key: `p:${p}`, text: `${p} · ${countText(c)}` }))
  }
  lines.push({ key: 't900', time: '9:00' }, { key: 'z', text: 'Final pack up & get ready' })
  return lines
}

/* One client's pack list in her shorthand: "S + L Skinless jerk thigh", "2 L Seasoned rice", "Mac". */
export function packList(job) {
  const agg = []
  ;(job.lines || []).forEach((l) => {
    if (!(Number(l.unit_price) > 0)) return
    const base = baseOf(l.description)
    if (!base) return
    const sz = sizeOf(l.description)
    let a = agg.find((x) => x.base === base)
    if (!a) { a = { base, sizes: [] }; agg.push(a) }
    const q = Math.round(Number(l.qty) || 1)
    a.sizes.push(q > 1 ? `${q}${sz ? ` ${sz}` : ''}` : sz)
  })
  return agg.map((a) => ({ key: `${job.id}|${a.base}`, text: `${a.sizes.filter(Boolean).join(' + ')} ${shortOf(a.base)}`.trim() }))
}

export const containers = (jobs) => jobs.reduce((t, j) => t + (j.lines || []).filter((l) => sizeOf(l.description) && Number(l.unit_price) > 0)
  .reduce((a, l) => a + Math.round(Number(l.qty) || 1), 0), 0)
