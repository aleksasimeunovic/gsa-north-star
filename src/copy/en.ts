// All UI text. British spelling, plain language, short sentences, no em dashes.
import { FIELD_NAMES } from '../data/scenarios'
import type { FieldId, PartCrop, MeasureId, CaseKind, ScenarioId } from '../data/scenarios'
import type { StepId, WorkId } from '../logic/application'
import type { CaseState } from '../logic/advisor'
import type { Outcome } from '../state/actions'
import type { MomentGroupId, MomentId } from '../logic/moments'
import type { Source } from '../logic/farm'
import type { Severity } from '../logic/readiness'
import type { EvidenceSource } from '../logic/opening'
import type { ImpactReason } from '../logic/status'
import type { Mark } from '../logic/severity'
import type { Holder, Stop } from '../logic/waiting'
import type { DrawProblem } from '../logic/drawing'
import { toEuros, type Currency } from '../logic/estimate'

const num = new Intl.NumberFormat('en-GB')
export const formatNumber = (n: number) => num.format(Math.round(n))
let currency: Currency = 'eur'
/** Set from the Prototype panel's "Amounts in" before each render. */
export const setCurrency = (c: Currency) => {
  currency = c
}
/** An amount, from dinars, in the currency chosen. `exact` for a worked-out sum (whole euros). */
export const formatDinars = (n: number, exact = false) => (currency === 'eur' ? `€${formatNumber(toEuros(n, exact))}` : `${formatNumber(n)} dinars`)
export const formatHa = (ha: number) => `${ha.toFixed(2)} ha`
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dateYearFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
export const formatDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`))
export const formatDateYear = (iso: string) => dateYearFmt.format(new Date(`${iso}T00:00:00Z`))
/** The last four digits of an account as the bank writes them: 2291 is 22-91. */
export const formatEnding = (digits: string) => `${digits.slice(-4, -2)}-${digits.slice(-2)}`
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))

export const en = {
  appName: 'GSA',
  appSub: 'Subsidies 2026',
  /** Every answer is kept as he goes. */
  save: {
    saving: 'Saving…',
    saved: (time: string) => `Saved ${time}`,
    failed: 'Not saved. Trying again',
    retry: 'Retry',
  },
  yes: 'Yes',
  no: 'No',
  change: 'Change',
  close: 'Close',
  details: 'Details',

  /** The one status signal, worded the same on every screen. */
  mark: {
    done: 'Done',
    todo: 'To answer',
    waiting: 'Waiting for a check',
    error: 'Needs fixing',
  } satisfies Record<Mark, string>,

  readiness: {
    headline: {
      renewal: 'Renew your status before you can submit',
      blocked: 'Not ready to submit yet',
      notReady: 'Not ready',
      fix: (n: number) => `${n} to fix`,
      todo: (n: number) => `${n} to answer`,
      renew: 'Renew your status first',
      look: (n: number) => `${n} to look at`,
      waiting: (n: number) => `${n} waiting on others`,
      ready: 'Ready to submit',
      submitted: 'Submitted',
    },
    group: {
      error: 'Needs fixing',
      todo: 'To answer',
      look: 'To look at',
      waiting: 'Waiting on others',
    } satisfies Record<Severity, string>,
  },

  /** Who has a thing that waits. */
  holders: {
    jelena: 'Jelena',
    bank: 'the bank',
    animal_registry: 'the animal registry',
    land_registry: 'the land registry',
    paying_agency: 'the paying agency',
    farm_register: 'the farm register',
  } satisfies Record<Holder, string>,
  with: (who: string) => `With ${who}`,

  fields: FIELD_NAMES satisfies Record<FieldId, string>,
  crops: {
    wheat: 'Wheat',
    maize: 'Maize',
    sunflower: 'Sunflowers',
    grassland: 'Grassland and fodder',
    barley: 'Barley',
    soya: 'Soya',
    unsown: 'Nothing sown',
  } satisfies Record<PartCrop, string>,
  measures: {
    plant_production: 'Basic support for plant production',
    cows_raising_calves: 'Cows raising calves for fattening',
    fertiliser: 'Mineral fertiliser',
    diesel: 'Diesel for field work',
    certified_seed: 'Certified seed',
    insurance: 'Crop and animal insurance',
    breeding_cattle: 'Quality breeding cattle',
    insemination: 'Artificial insemination',
    green_cover: 'Eco-scheme: green cover over winter',
    irrigation: 'Watering your fields',
    organic: 'Organic production',
    milk: 'Milk premium',
    fattening: 'Fattening cattle',
  } satisfies Record<MeasureId, string>,
  impact: {
    river_unsown: (ha: string, about: string) => `Nothing is sown on ${ha} of ${FIELD_NAMES.river}, about ${about} less`,
    road_took_area: (ha: string, about: string) => `The road took ${ha}, about ${about} less`,
    road_pending_correction: (ha: string, about: string) => `${ha} doesn't count until checked, about ${about} less`,
  } satisfies Record<ImpactReason, (ha: string, about: string) => string>,

  estimate: {
    title: 'Estimated subsidy',
    notYet: 'Not in your estimate yet',
    notYetWhy: 'The amount is worked out after the state checks it',
    none: 'Your estimate appears once you choose your incentives',
    afterChecks: 'Your incentives are worked out after checks',
    provisional: (what: string) => `Provisional until you've checked ${what}`,
    pending: { field_river: FIELD_NAMES.river, field_road: FIELD_NAMES.road, field_bought: 'the parcel you bought', measures: 'your incentives', receipts: 'your input receipts' } as Record<string, string>,
    about: (d: string) => `About ${d}`,
    caveat: 'The payment still depends on inspection and final eligibility.',
    how: 'How is this worked out?',
    land: (ha: string) => `Your fields add up to ${ha}`,
    plant: (ha: string, rate: string, total: string) => `${ha} × ${rate} a hectare = ${total}`,
    cows: (n: number, from: string, to: string, rate: string, total: string) => `${n} cows calved from ${from} to ${to}, so ${n} × ${rate} a cow = ${total}`,
    sum: (exact: string) => `Together that's ${exact}`,
    total: (exact: string, about: string) => `Together that's ${exact}, which rounds to about ${about}`,
  },

  scenarios: {
    second_year: 'Second year',
  } satisfies Record<ScenarioId, string>,
}

/** The header, the same for both of them. */
export const header = {
  deadline: (n: number, closes: string) => (n < 0 ? `Closed on ${closes}` : n === 0 ? `Last day · closes today` : `${n === 1 ? '1 day' : `${n} days`} left · until ${closes}`),
  days: (n: number) => (n < 0 ? 'Closed' : n === 0 ? 'Last day' : n === 1 ? '1 day' : `${n} days`),
  help: 'Help',
  farmerHelp: [
    ['Answer only what changed', 'GSA filled in the rest from last year and the registries. The bar at the bottom always says what is left.'],
    ['Nothing gets lost', 'Every answer is saved as you give it. Close GSA whenever you like and carry on later.'],
    ['You can change your mind', 'Every answer has a Change button until you submit, and you can still send changes until the deadline.'],
    ['When a record is wrong', 'Say what is right. GSA keeps both, and the office that owns the record checks it while you carry on.'],
  ],
  advisorHelp: [
    ['Cases', 'Only problems a farmer sent you, the ones that need you first. Each says who acts next.'],
    ['Referring a case', 'It moves to the office that owns the record. You record their decision when it comes.'],
    ['Farmers', "Open a farmer's application to see exactly what they see."],
  ],
  advisorTitle: (name: string, office: string) => `${name}, your advisor at ${office}`,
  advisorText: `Send her one problem you can't solve yourself, like who owns ${FIELD_NAMES.upper}. She sees your answers and your note.`,
  advisorAsk: `Ask about ${FIELD_NAMES.upper}`,
  advisorHasIt: `She has ${FIELD_NAMES.upper}. You can see where it is.`,
  advisorSee: `See ${FIELD_NAMES.upper}`,
  account: (name: string) => `Account: ${name}`,
  farm: (n: string) => `Farm ${n}`,
  jelena: (name: string) => `${name}, Advisor`,
  advisorSub: 'Advisor',
  language: 'Language',
  serbian: 'Srpski prevod je u pripremi.',
  signOut: 'Sign out',
  allSaved: 'Everything is saved',
  signedOut: 'You are signed out',
  signedOutText: 'Everything is saved, and it will be here when you come back.',
  signIn: 'Sign in again',
  context: (name: string, farm: string) => `${name} · Farm ${farm}`,
}

/** Where a question comes from: a record is a fact, the photo only suggests. */
export const evidence = {
  record: (source: string, date?: string) => `On record · ${source}${date ? `, ${date}` : ''}`,
  suspect: (source: string, date?: string) => `GSA suspects · ${source}${date ? `, ${date}` : ''}`,
  source: {
    bank: 'your bank',
    animal_registry: 'animal registry',
    land_map: 'land map',
    land_registry: 'land registry',
    photo: 'satellite photo',
    documents: 'your documents',
  } satisfies Record<EvidenceSource, string>,
}

/** The opening screen: how little this year asks. */
export const opening = {
  title: (name: string, n: number) => `Welcome back, ${name}. This year GSA asks you about ${n} things`,
  progress: (done: number, n: number) => `${done} of ${n} answered`,
  ask: {
    renewal: 'Your active farmer status',
    bank: 'Your account for payments',
    herd: 'Your animals',
    field_river: `Part of ${FIELD_NAMES.river}`,
    field_road: `The road strip on ${FIELD_NAMES.road}`,
    field_bought: 'The parcel you bought',
    field_upper: `Who owns ${FIELD_NAMES.upper}`,
    measures: 'Your incentives',
    receipts: 'A clearer diesel receipt',
  } as Record<string, string>,
  questions: (n: number) => `${n} questions`,
  kept: 'Carried over from last year, nothing to do',
  and: 'and',
  fields: (n: number) => `${n} unchanged fields:`,
  details: 'Your name and address:',
  incentives: (n: number) => `Last year's ${n} are ready to apply for again`,
  start: (what: string) => `Start: ${what.charAt(0).toLowerCase()}${what.slice(1)}`,
  continue: (step: string) => `Continue: ${step}`,
}

export const home = {
  activeFarmer: "You're an active farmer for this year",
  stepDone: (step: string) => `Nothing left to do in ${step.toLowerCase()}`,
  stepWaiting: (n: number) => (n === 1 ? '1 is waiting for a check. You can still submit' : `${n} are waiting for a check. You can still submit`),
  continueTo: (step: string) => `Continue: ${step}`,
  backToList: 'Back to the list',
  now: 'Now',
  stepFinished: (step: string) => `${step} done`,
  submitted: 'Your application is submitted.',
  seeReceipt: 'See your receipt',
  // Said to screen readers when the list changes.
  announce: {
    done: (task: string) => `${task}: done.`,
    waiting: (task: string) => `${task}: waiting for a check.`,
    removed: (work: string) => `No longer needed: ${work}.`,
    next: (task: string) => `Next: ${task}.`,
    undone: 'Your last answer is undone.',
  },
}

/** What his last answer did, in one line. */
export const after = {
  done: (task: string) => `${task} saved`,
  waiting: (task: string) => `${task} sent for a check`,
  removed: (work: string) => `No longer needed: ${work.toLowerCase()}`,
  more: (work: string) => `Added: ${work.toLowerCase()}`,
  undo: 'Undo',
  undoLabel: 'Undo your last answer',
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1)
/** A problem with Jelena, as the farmer reads it at each step: his part, whether he has to do anything, what happens next. `papers`: she has them already. */
const handoff = (office: string, paper: string, blocks = false, papers = false): Record<CaseState, [string, string, string]> => {
  const submit = blocks ? 'You can submit once this is done' : 'You can still submit'
  return {
    assigned: ['Sent to Jelena', 'No, unless she contacts you', `She takes it to ${office}${papers ? '' : ', or asks you for a paper'}. ${submit}`],
    waiting_farmer: [`Send Jelena your ${paper}`, 'Yes, add a photo of it', `Jelena takes it to ${office}. ${submit}`],
    waiting_office: ['Done', 'No, unless they contact you', `${capital(office)} checks it, and the result appears here. ${submit}`],
    resolved: ['Done', 'No', 'Nothing more'],
  }
}
const handoffLine = (office: string, paper: string): Record<CaseState, string> => ({
  assigned: 'Jelena says who acts next',
  waiting_farmer: `Jelena needs your ${paper}`,
  waiting_office: `${capital(office)} checks it`,
  resolved: `${capital(office)} has decided`,
})

export const tasks = {
  title: {
    renewal: 'Renew your active farmer status',
    bank: 'Account for payments',
    calvings: 'Cows that calved',
    herd: 'Your herd',
    pigs: 'Your pigs',
    field_river: FIELD_NAMES.river,
    field_road: FIELD_NAMES.road,
    field_bought: 'The parcel you bought',
    field_upper: FIELD_NAMES.upper,
    details: 'Your details',
    measures: 'Choose your incentives',
    receipts: 'Your input receipts',
  } as Record<string, string>,
  receiptsMissingTitle: 'Upload your input receipts',
  /** The one next action, said as what to do. */
  start: { bank: 'Start with your account for payments', renewal: 'Start by renewing your active farmer status' } as Record<string, string>,
  action: {
    renewal: 'Renew your active farmer status',
    bank: 'Check your account for payments',
    calvings: 'Confirm your cows that calved',
    herd: 'Check your herd',
    pigs: 'Tell us about your pigs',
    field_river: `Check ${FIELD_NAMES.river}`,
    field_road: `Check ${FIELD_NAMES.road}`,
    field_bought: 'Check the parcel you bought',
    field_upper: `Sort out who owns ${FIELD_NAMES.upper}`,
    measures: 'Choose your incentives',
    receipts: 'Confirm your input receipts',
  } as Record<string, string>,
  /** A confirmation's one button. */
  confirm: "Yes, that's right",
  review: 'Review this boundary',
  reviewParcel: 'Review this parcel',
  reviewSplit: 'Split the field on the map',
  changeSplit: 'Change the divider line',

  work: {
    river_split: 'Split the field',
    road_redraw: 'Redraw the field',
    pigs_declare: 'Declare your pigs',
    bank_enter: 'Type in your account number',
    bought_add: 'Name the field and give its crop',
  } satisfies Record<WorkId, string>,
  bank: {
    context: (date: string) => `Your bank closed the account payments went to on ${date}`,
    registered: 'In the farm register',
    fromBank: 'New account from your bank',
    /** The last four digits as the bank writes them: 22-91. */
    ending: (n: string) => `Account ending ${formatEnding(n)}`,
    show: 'Show the whole number',
    hide: 'Hide the number',
    question: (n: string) => `Should your subsidy be paid into the account ending ${formatEnding(n)}?`,
    answerYes: 'Yes, the new account',
    answerNo: 'No, another account',
    label: 'Account number for payments',
    hint: '18 digits',
    example: '160-0000000123456-78',
    error: 'Enter all 18 digits, like 160-0000000452922-91',
    save: 'Save',
    paidTo: (n: string) => `Paid into the account ending ${formatEnding(n)}`,
  },

  calvings: {
    lead: (n: number) => `${n} cows calved between 1 April and 31 March`,
    source: 'From the animal registry',
    wrong: 'Not right? Ask the registry to check',
    asked: (n: number) => `The registry will check, and ${n} counts until then`,
    askedWith: (his: string, n: number) => `You said ${his}. ${n} counts until the registry checks`,
    done: (n: number) => `${n} cows calved`,
  },

  suggest: {
    green_cover: `${FIELD_NAMES.river} and ${FIELD_NAMES.upper} stayed green all winter`,
    insemination: (n: number) => `${n} inseminations by your vet since last April`,
    long: `Satellite photos show ${FIELD_NAMES.river} and ${FIELD_NAMES.upper} green from November to March, which may be the cover this incentive pays for.`,
    has: { green_all_winter: 'Winter satellite photos of your fields', inseminations: (n: number) => `${n} inseminations in the animal registry` },
    checks: {
      plant_production: 'Your receipts, and the area you farm',
      cows_raising_calves: 'Each calving in the animal registry',
      green_cover: 'That the fields stay covered until spring',
      insemination: "Your vet's certificate",
    } as Partial<Record<MeasureId, string>>,
    useFields: (n: number) => `Use the ${n} fields that stayed green`,
    riverPart: (part: string) => `${FIELD_NAMES.river} (${part.toLowerCase()})`,
  },

  unreadable: {
    action: 'Send a clearer diesel receipt',
    context: 'Too blurry to read the amount',
    hint: 'A new photo in good light, the whole receipt in it',
    upload: 'Choose a new photo',
  },

  renewal: {
    body: 'You need it to submit. Prepare the rest first',
    button: 'Renew',
  },

  herd: {
    lastYear: 'Last year you declared',
    registry: 'Animal registry today',
    registryShort: 'Animal registry',
    yoursToday: 'You, today',
    question: (n: number) => `Do you have ${n} cattle now?`,
    summary: (reg: number, last: number) => `Registry ${reg}, declared last year ${last}`,
    done: (n: number) => `${n} cattle`,
    countLabel: 'How many cattle do you have today?',
    countHint: 'Include calves',
    countError: 'Enter a whole number, like 41',
    countUnit: 'cattle',
    countSave: 'Save',
    /** Same words wherever the herd appears. */
    waiting: (reg: number) => `The animal registry checks it, and its ${reg} counts until then`,
  },

  /** Dedovina, still in his late father's name. Who acts next is said in Jelena's words as she moves it. */
  inherit: {
    context: (owner: string) => `The land registry lists it in the name of ${owner}`,
    owner: 'Owner on the land registry',
    ownerValue: (owner: string) => `${owner}, your late father`,
    since: 'Record last changed',
    why: 'Only the land registry can change the owner, and it needs your inheritance papers',
    question: 'Who will sort this out?',
    jelena: 'Ask Jelena for help',
    self: "I'll go to the land registry myself",
    noteExample: 'I have the inheritance decision',
    /** Asked for in the same step, so Jelena never has to send the case back for it. */
    photo: 'Add a photo of your inheritance decision (optional)',
    photoWhy: 'The land registry needs it, so Jelena can take it there straight away',
    askInstead: 'Ask Jelena instead',
    state: {
      assigned: 'Jelena has it',
      waiting_farmer: 'Jelena needs your inheritance decision',
      waiting_office: 'Jelena referred it to the land registry',
      resolved: 'The land registry has decided',
    } satisfies Record<CaseState, string>,
    self_: 'You take it to the land registry',
    /** Whose turn it is, in one line, on his phone and her desk. */
    line: {
      none: 'You choose who takes it to the land registry',
      self: 'You take your papers to the land registry',
      ...handoffLine('the land registry', 'inheritance decision'),
    } as Record<CaseState | 'none' | 'self', string>,
    asks: 'Jelena asks for a photo of your inheritance decision',
    upload: 'Add a photo of it',
    file: 'Inheritance decision.jpg',
    outcome: {
      changed: `The land registry put ${FIELD_NAMES.upper} in your name`,
      kept: `The land registry kept your father's name on ${FIELD_NAMES.upper}. Ask Jelena what it needs`,
    } satisfies Record<Outcome, string>,
    counts: `${FIELD_NAMES.upper} still counts in full. No change to your estimate`,
    /** Taking it there himself; with Jelena, the same words as any problem she has. */
    answers: { self: ['Take your inheritance decision there', 'Yes, go to the land registry', 'It checks your papers and changes the owner. You can still submit'] as [string, string, string] },
  },

  river: {
    /** What the photo shows, no more. */
    context: 'Part of this field looks different on the new photo',
    lastYear: 'Your field last year',
    lastYearValue: (ha: string, crop: string) => `${ha} · ${crop}`,
    different: 'Looks different',
    differentValue: (ha: string) => `About ${ha}`,
    showPhoto: 'New this year',
    showField: 'Last year',
    question: 'What grows in the part that looks different?',
    same: 'The same as the rest of the field',
    other: 'Something else',
    oneCrop: 'The same crop in the whole field',
    mayCheck: 'the state may still check it',
    split: (a: string, b: string) => `${a} and ${b}`,
    part: (crop: string, area: string) => `${area} · ${crop}`,
    pastLand: (counted: string) => `The land registry checks your edge, and ${counted} counts until then`,
  },

  road: {
    context: (d: string) => `Part of your field last year. Road on the land map since ${d}`,
    area: (from: string, to: string) => `${from} becomes ${to}`,
    payment: (about: string) => `About ${about} less`,
    question: 'Is this strip road now?',
    ifYes: (from: string, to: string, about: string) => `If it is, ${from} becomes ${to}, about ${about} less`,
    yes: "Yes, it's road now",
    no: "None of it is road, it's still my field",
    moved: 'Yes, but I moved its edge',
    editTitle: 'Move the outline onto the road',
    editHint: 'Pull its edge onto the road.',
    done: (left: string) => `Now ${left}`,
    correctionAsked: "The land registry checks the strip. The land map's area counts until then",
    landMap: 'On the land map',
    yours: 'You say',
  },

  bought: {
    context: (d: string) => `The land registry shows a parcel in your name since ${d}`,
    question: 'Will you farm it this year?',
    yes: 'Yes, I farm it',
    no: 'No, not this year',
    draw: 'Add it',
    notFarmed: 'Not farmed this year',
  },

  pigs: {
    context: (n: number) => `The animal registry shows ${n} pigs. You declared none last year`,
    question: 'Are they only for your household?',
    hint: "Household pigs don't need declaring",
    answerYes: 'Household only',
    answerNo: 'I keep them to sell',
    household: 'Household only, nothing to declare',
    declared: (n: number) => `${n} pigs declared`,
  },

  /** Reused without asking. */
  details: {
    title: "Farmer's data",
    holder: 'Name',
    place: 'Address',
    active: 'Active farmer',
    activeYes: 'Yes, this year',
    onRegister: (what: string) => `${what} on the farm register`,
    wrong: "It isn't right",
    asked: "Correction asked for. The record's office checks it",
  },

  measures: {
    groupLast: 'You applied for these last year',
    applyAll: 'Apply to all again',
    groupSuggested: 'Recommended for your farm',
    groupMore: (n: number) => `${n} more you can apply for`,
    groupNot: (n: number) => `${n} you can't apply for this year`,
    /** One plain reason it doesn't fit this year: no amount, no advice. */
    lacks: {
      organic: 'Your land is still changing to organic, for 2 more months',
      milk: 'The animal registry shows 2 dairy cows too few',
      fattening: 'The animal registry shows 5 cattle in fattening too few',
    } as Partial<Record<MeasureId, string>>,
    /** When each opens to him, from the same records: a fact, never advice. */
    opens: {
      organic: 'It counts as organic from July, so you can apply next year',
      milk: 'You can apply once the registry shows 2 more',
      fattening: 'You can apply once the registry shows 5 more',
    } as Partial<Record<MeasureId, string>>,
    applyFor: (name: string) => `Apply for ${name}`,
    applyThis: 'Apply for this',
    remove: 'Remove',
    backToList: 'Back to the list',
    basis: { records: 'GSA has what it needs', adds: (list: string) => `You add: ${list}` },
    body: {
      why: 'Why GSA recommends it',
      has: (n: number) => `Already on record (${n})`,
      add: 'Needed from you',
      progress: (done: number, n: number) => `${done} of ${n} added`,
      left: (n: number) => (n === 1 ? '1 thing to add' : `${n} things to add`),
      checks: 'The state still checks',
    },
    chosen: (n: number, fit: number) => `${n} of ${fit} chosen`,
    plant: (ha: string, rate: string, total: string) => `${ha} × ${rate}, about ${total}`,
    cows: (n: number, rate: string, total: string) => `${n} cows that calved × ${rate}, about ${total}`,
    appliedToFix: (applied: string, fix: string) => `${applied}, ${fix}`,
    appliedFor: (n: number) => (n === 1 ? 'Applied for 1 incentive' : `Applied for ${n} incentives`),
    aboutOpen: (name: string) => `All about ${name}`,
    showMap: 'Show on map',
    showOne: (field: string) => `Show ${field} on the map`,
    panel: {
      why: 'Why it may fit your farm',
      pays: 'What it could pay you',
      noRate: 'The amount is worked out after checks',
    },
    pays: {
      fertiliser: 'Part of the cost of mineral fertiliser',
      diesel: 'Part of the cost of diesel for field work',
      certified_seed: 'Part of the cost of certified seed',
      insurance: 'Part of your insurance premium',
      breeding_cattle: 'For each breeding cow in the herd book',
      insemination: 'Part of the cost of artificial insemination',
      green_cover: 'For each hectare kept green from autumn to spring',
      irrigation: 'Part of the cost of watering your fields',
    } as Partial<Record<MeasureId, string>>,
    why: {
      plant_production: 'You farm arable land and meadow',
      cows_raising_calves: 'Your cows calved this year',
      fertiliser: 'You grow wheat and maize',
      diesel: 'You work your own fields',
      certified_seed: 'You sow wheat',
      insurance: 'Your crops and cattle can be insured',
      breeding_cattle: 'You keep cows for breeding',
      insemination: 'Your cows calved this year',
      green_cover: 'You have arable fields',
      irrigation: 'You grow field crops',
    } as Partial<Record<MeasureId, string>>,
    newCrop: (crop: string) => `You sow ${crop} on ${FIELD_NAMES.river} this year`,
    stillToFill: (list: string) => `Still to fill in: ${list}`,
    applied: 'Applied',
    toFix: 'Needs fixing',
    ruledOut: "Can't be paid this year",
    attached: (name: string) => `Attached: ${name}`,
    error: {
      upload: 'Add a photo or PDF',
      number: 'Enter a number, like 50',
      text: 'Fill this in',
      longtext: 'Fill this in',
      choice: 'Choose one',
      fields: 'Choose at least one field',
      confirm: 'Tick the box',
      auto: '',
    },
  },

  /** What each measure needs. `short` is how a task lists what's left. */
  requirement: {
    land: { label: 'Your fields', short: 'fields' },
    receipts: { label: 'Your input receipts', short: 'receipts' },
    calvings: { label: 'Calvings in the animal registry', short: 'calvings' },
    fertiliser_receipt: { label: 'Fertiliser receipt', short: 'fertiliser receipt' },
    who_works: { label: 'Who works your land?', short: 'who works your land', options: { own: 'I do, with my own tractor', contractor: 'A contractor does' } },
    contract: { label: 'Your contract with the contractor', short: 'contract' },
    seed_label: { label: 'The label from the seed bag', hint: 'A photo is enough', short: 'seed label' },
    seed_kg: { label: 'How much certified seed did you buy?', unit: 'kg', short: 'kilograms of seed' },
    insurer: { label: 'Insurance company', short: 'insurance company' },
    policy: { label: 'Your insurance policy', short: 'policy' },
    herd_book: {
      label: 'Are your cows entered in the herd book?',
      short: 'herd book',
      options: { yes: 'Yes', no: 'No' },
      ruledOut: 'It only pays for cows in the herd book',
    },
    vet_certificate: { label: "Your vet's insemination certificate", short: 'vet certificate' },
    cover_fields: { label: 'Which fields stay green over winter?', short: 'fields' },
    cover_promise: { label: "I'll keep them covered from autumn to spring", short: 'your promise' },
    water_permit: { label: 'Your permit to take water', hint: 'From the water authority, a photo is enough', short: 'water permit' },
    how_water: { label: 'How do you water your fields?', example: 'A pump from a well', short: 'how you water' },
  } as Record<string, { label: string; short: string; hint?: string; example?: string; unit?: string; options?: Record<string, string>; ruledOut?: string }>,

  auto: {
    land: (ha: string, n: number) => `${ha} in ${n} fields`,
    files: (n: number) => `${n} files`,
    receiptsMissing: 'Still to upload',
    blurryShort: 'a clearer diesel receipt',
    calvings: (n: number) => `${n} cows calved`,
    fertiliser_receipt: 'Found in your receipts',
  },

  receipts: {
    needed: 'Plant production support needs them',
    upload: 'Choose a photo or PDF',
    files: (n: number) => `${n} files attached`,
    file: (kind: string, date: string) => `${kind}, added ${date}`,
    pdf: 'PDF',
    photo: 'Photo',
    readable: 'Readable',
  },

}

/** Anything someone else settles, in the same words wherever it appears. */
/** Asking Jelena about any question he can't answer himself. */
export const ask = {
  cant: "I can't do this myself",
  title: 'Ask Jelena for help',
  about: (what: string) => `Jelena will see “${what}” and your answers so far`,
  which: 'What do you need help with?',
  note: 'A note for Jelena (optional)',
  send: 'Send to Jelena',
  changeMind: 'Change my mind',
  takeBack: "I'll do it myself",
  attached: 'Added',
  upload: 'Add a photo of it',
  file: 'Photo for Jelena.jpg',
  yours: 'You can answer this now',
  state: {
    assigned: () => 'Jelena has it',
    waiting_farmer: () => 'Jelena needs a paper from you',
    waiting_office: (office) => `Jelena referred it to ${office}`,
    resolved: (office) => `${capital(office)} has decided, and you can answer`,
  } satisfies Record<CaseState, (office: string) => string>,
}

export const settled = {
  handoff,
  handoffLine,
  part: 'Your part',
  who: 'Who settles it',
  todo: 'Do you need to do anything?',
  next: 'What happens next',
  counts: 'Counts until then',
  done: 'Done',
  nothing: 'No, unless they contact you',
  checks: (who: string, what: string) => `${who[0].toUpperCase()}${who.slice(1)} checks ${what}, and the result appears here. You can still submit`,
  what: { herd: 'the number', calvings: 'the number', field_road: 'the strip', field_river: 'your edge', details: 'your correction', added: 'both fields', other: 'it' } as Record<string, string>,
  none: 'No change to your estimate',
  value: (v: string) => `${v}. No change to your estimate`,
  area: (now: string, less: string, back: string) => `${now}, about ${less} less. If they agree with you: back to ${back}`,
  leftOut: (ha: string, more: string) => `Your ${ha} doesn't count. If they agree with you: about ${more} more`,
  until: (v: string) => `Counts until then: ${v}`,
  line: (who: string) => `${who[0].toUpperCase()}${who.slice(1)} acts next`,
  stops: {
    farmer: 'You',
    jelena: 'Jelena',
    bank: 'The bank',
    animal_registry: 'Animal registry',
    land_registry: 'Land registry',
    paying_agency: 'Paying agency',
    farm_register: 'Farm register',
  } satisfies Record<Stop, string>,
}

/** Sending a photo or a file, and looking at it again. */
export const upload = {
  sending: 'Uploading…',
  checking: 'Checking the photo…',
  view: (name: string) => `View ${name}`,
  viewShort: 'View',
  replace: 'Replace',
  today: 'added today',
  close: 'Close',
}

export const map = {
  title: 'Map of your fields',
  /** A change on the map names its source, never a meaning: suspected from the photo, known from a record. */
  flag: (d: string) => `Looks different\non the photo of ${d}`,
  photoDate: (d: string) => `Satellite photo, ${d}`,
  strip: (ha: string, d: string) => `${ha} road on the\nland map since ${d}`,
  imagery: 'Imagery © Esri',
  keys: 'Drag or arrow keys move the map, plus or minus zoom',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  /** Last year's field drawn on this year's photo: there is only one photo, so the date never pretends otherwise. */
  lastYearOnPhoto: (d: string) => `Last year's field, on the photo of ${d}`,
  key: {
    title: 'What the lines mean',
    items: {
      field: 'Your field',
      suggested: 'GSA suspects or suggests',
      draft: 'Not confirmed yet',
      question: 'Land in question',
      land: 'Farmland on the land map',
      neighbour: "Neighbour's field",
      guide: 'Edge a point can join',
      error: "Can't go here",
    },
  },
  open: (what: string) => `Open the map: ${what}`,
  backToField: 'Back to the field',
  sheetMore: 'Show more about this step',
  sheetLess: 'Show more of the map',
  backToFields: 'Back to your fields',
  wholeFarm: 'Whole farm',
  neighbour: "Neighbour's field",
  back: 'Back',
  backMore: ' to your application',
}

export const draw = {
  loading: 'Loading the map',
}

const KEYS = 'Arrow keys move it, and Delete takes it out'
const CROSSES = "The outline can't cross itself"

/** The same tools wherever he moves a shape on the map. */
export const shapeTools = {
  undo: 'Undo',
  undoHint: 'Undo your last move',
  redo: 'Redo',
  redoHint: 'Redo your last move',
  snap: 'Snap',
  snapHint: 'Join points to the edges on the photo',
  snapStop: "Don't join",
  undoIdle: 'Nothing to undo yet',
  joined: 'Joined the edge on the photo',
  reset: 'Reset',
  removeMouse: 'Double-click a point to remove it',
  removeTouch: 'Double-tap a point to remove it',
}

const EDGE_STOP = "The line stops at your field's edge"

export const split = {
  step: (n: number) => `Step ${n} of 3`,
  lineTitle: 'Where does the crop change?',
  check: {
    suggested: 'GSA drew the dashed line from the photo. It may be wrong.',
    onMap: "GSA's suggestion",
    yours: 'Your line.',
    question: 'Is this where the crop changes?',
    yes: "Yes, that's right",
    no: 'No, I need to change it',
  },
  yourLine: 'Pull the line to where the crop changes.',
  yourEdge: "Pull the line, or your field's edge, into place.",
  changeEdge: "Change my field's edge",
  twoFingers: 'Move the map with two fingers',
  fieldNow: (ha: string, by: string, more: boolean) => `You say your field is ${ha}, ${by} ${more ? 'more' : 'less'}.`,
  pastLand: 'Past the farmland on the land map: the land registry checks it',
  bendLabel: (n: number) => `Bend ${n} in the line`,
  cornerLabel: (n: number) => `Corner ${n} of your field`,
  keys: KEYS,
  tips: { line: 'Pull to bend', edge: 'Pull to move', bend: 'Drag to move', corner: 'Drag to move' },
  tools: {
    ...shapeTools,
    label: 'Tools for the line and your field',
    resetIdle: "This is GSA's line",
    resetHint: "Go back to GSA's line and your field as registered",
  },
  stopped: {
    edge: EDGE_STOP,
    leaves_field: EDGE_STOP,
    crosses_itself: "The line can't cross itself, so it stopped here",
    too_small: 'Each part needs at least 0.10 ha',
  },
  part: { top: 'Part 1', bottom: 'Part 2', left: 'Part 1', right: 'Part 2' },
  partArea: (part: string, area: string) => `${part} · ${area}`,
  areaCrop: (area: string, crop: string) => `${area} · ${crop}`,
  cropsTitle: "What's growing in each part?",
  cropsHint: 'Tap a part on the map, or choose here',
  cropFor: (part: string, area: string) => `${part}, ${area}`,
  choose: 'Choose a crop',
  sameError: 'Choose something different from the other part',
  cropMissing: 'Choose a crop',
  effectsTitle: 'What this changes in your application',
  effects: {
    changes: 'What changes',
    stays: 'What stays the same',
    decide: 'What needs your decision',
    nothingToDecide: 'Nothing else needs your decision.',
    field: FIELD_NAMES.river,
    total: 'Its size',
    totalMoved: (ha: string, by: string, more: boolean) => `${ha}, ${by} ${more ? 'more' : 'less'}`,
    edge: 'Its edge',
    pastLand: (claimed: string, counted: string) => `You say ${claimed}. ${counted} counts until the land registry checks`,
    newCrop: (crop: string) => `Recommended for your ${crop}, not chosen`,
    notRecommended: 'Not recommended',
    left: 'Left in Land',
    becomes: 'becomes',
    plant: 'Basic support for plant production',
    bothCount: 'Covers both parts',
    oneCounts: (ha: string) => `Covers only ${ha}, because nothing is sown on the rest`,
    cover: 'Covers both parts. Change it in Incentives',
    estimate: 'Your estimate',
    sameMoney: 'No change, because both crops pay the same per hectare',
    less: (about: string) => `About ${about} less, because land with nothing sown isn't paid`,
    smaller: (about: string) => `About ${about} less, because your field is smaller`,
    more: (about: string) => `About ${about} more, because your field is larger`,
  },
  next: 'Continue',
  back: 'Back',
  confirm: 'Confirm',
}

export const finish = {
  submit: {
    leftIn: (count: string, parts: number) => `${count}, in ${parts === 1 ? '1 part' : `${parts} parts`}`,
    readyTitle: 'Ready to submit. The state still checks:',
    goTo: (what: string) => `Go to: ${what}`,
    awaitingNote: 'You can still submit',
    checks: {
      eligibility: 'That you and each incentive are eligible',
      records: 'Your answers against the registries',
      inspection: 'Some farms are inspected on the ground',
      payment: 'The final amount, which may differ from the estimate',
    },
    declarationTitle: 'Declaration',
    declaration: 'I confirm under full criminal and material liability that the information in this application is true.',
    button: 'Submit',
    signFirst: 'Tick the declaration to submit',
    /** The sheet before he submits with something still waiting. */
    before: {
      title: 'Before you submit',
      lead: 'You can submit now. Nothing here blocks you',
      /** Something takes money off his payment while it is checked. */
      warnTitle: 'Warnings can affect your payment',
      warnLead: 'You can still submit. Look at these once more first',
      review: 'Review',
    },
  },
  /** A submitted application he opened again. */
  amend: {
    banner: (ref: string) => `You are changing a submitted application (${ref}). It stays as submitted until you send your changes`,
    send: 'Send changes',
    discard: 'Discard changes',
    discardAsk: 'Discard your changes?',
    discardNote: 'Your application stays as you submitted it',
    keep: 'Keep changing',
  },
  receipt: {
    title: 'Your application is submitted.',
    when: (d: string) => `Submitted on ${d}`,
    reference: 'Reference number',
    referenceNote: 'Keep this number',
    copy: 'Copy the reference number',
    copied: 'Copied',
    print: 'Download or print',
    recapTitle: 'What you applied for',
    nextTitle: 'What happens next',
    next: [
      'The state checks your application against its records',
      'Some farms are inspected on the ground',
      "You'll see the decision and the payment in GSA",
    ],
    amendTitle: 'Need to change something?',
    amendText: 'You can amend it until the national deadline',
    amend: 'Amend',
  },
  renewal: {
    title: 'Renew your active farmer status',
    why: 'You need it to submit',
    button: 'Renew',
    doneTitle: "You're an active farmer.",
    doneNext: 'Next: your application',
    continue: 'Continue',
  },
}

/** What GSA knows about each part of his farm right now, each line changed with a pen. */
export const records = {
  titles: { details: "Farmer's data", animals: 'Your animals', land: 'Your fields', documents: 'Your documents' },
  more: { details: 'More data', animals: 'All about your animals', land: 'All your fields', documents: 'All your files' },
  save: 'Send',
  cancel: 'Cancel',
  correctionHint: "The record's office checks it; its value counts until then",
  numberError: 'Enter a whole number, like 14',
  textError: 'Enter the right value',
  youSaid: (v: string) => `You said ${v}`,
  youSay: (v: string) => `You say ${v}`,
  state: { records: 'To answer', confirmed: 'Done', checking: 'Waiting for a check' } satisfies Record<Source, string>,
  cattle: 'Cattle',
  pigs: 'Pigs',
  calvings: 'Cows that calved',
  period: (from: string, to: string) => `${from} to ${to}`,
  areaCrop: (ha: string, crop: string) => `${ha} · ${crop}`,
  unchangedFields: 'Unchanged fields',
  total: 'All your land',
  fieldCount: (n: number) => `${n} fields`,
  files: (n: number) => `${n} files`,
  addField: 'Add a field',
  farmNumber: 'Farm number',
  phone: 'Phone',
}

/** Adding a field on the map: where, its name and crop, its measures. */
export const fieldEdit = {
  titleNew: 'Add a field',
  yourField: 'Your field',
  step: (n: number, of: number) => `Step ${n} of ${of}`,
  place: 'Where is the field?',
  placeHint: 'Tap the land on the map, or choose it here',
  landLabel: 'Farmland on the land map',
  landNames: { block_5: 'Farmland on the land map' } as Record<string, string>,
  landChoice: (name: string, ha: string) => `${name}, ${ha}`,
  details: 'About the field',
  name: 'Name',
  nameExample: 'Ledina',
  nameError: 'Give the field a name',
  cropError: 'Choose what you grow there',
  crop: 'What are you growing there this year?',
  save: 'Save',
  saveChanges: 'Save',
  change: 'Change',
  remove: 'Delete field',
  removeAsk: (name?: string) => (name ? `Delete ${name}?` : 'Delete this field?'),
  removeNote: 'You can add it again',
  removeNo: 'Keep it',
  draw: 'Draw new parcel on the map',
  /** The farmland outline comes from older aerial photos: GSA proposes, he confirms. */
  confirmEdge: 'Is this the edge of your field?',
  confirmWhy: 'GSA drew this outline from older aerial photos, which can be wrong',
  confirmYes: "Yes, that's right",
  confirmNo: 'No, I need to change it',
  neighbourLine: (ha: string) => `Overlaps your neighbour's field by ${ha}. The paying agency checks it`,
  edges: 'Change its edges',
  line: (name: string, ha: string, crop: string) => `${name}, ${ha} · ${crop}`,
  sizeCrop: (ha: string, crop: string) => `${ha} · ${crop}`,
  /** GSA can't know what the photo shows is a house, so it says only that something is built there. */
  yard: {
    seen: 'The photo shows something built on it',
    house: 'Something built',
    title: 'Should this part stay out of your field?',
    editTitle: 'Move the outline onto what is built',
    why: "The photo shows something built here, with ground around it. Buildings and yards aren't farmland, and GSA drew this outline from the photo, which can be wrong",
    without: (field: string) => `${field} without the built part`,
    yes: 'Yes, leave it out',
    no: 'No, I need to change it',
    none: 'Nothing is built here',
    done: 'Done',
    label: (ha: string) => `Something built, ${ha}`,
    corner: (n: number) => `Corner ${n} of the built part`,
    keys: KEYS,
    tools: 'Tools for the built part',
    resetHint: "Go back to GSA's outline",
    resetIdle: "This is GSA's outline",
    stopped: {
      outside_field: "It stays inside your field, so it stopped here",
      crosses_itself: CROSSES,
      too_small: 'The built part needs at least 0.01 ha',
    },
  },
  /** The road strip, edited like the yard when the land map's outline is wrong. */
  road: {
    label: (ha: string) => `Road, ${ha}`,
    corner: (n: number) => `Corner ${n} of the road`,
    keys: KEYS,
    tools: 'Tools for the road',
    resetHint: "Go back to the land map's road",
    resetIdle: "This is the land map's road",
    stopped: {
      outside_field: "Only the road on your field counts, so it stopped at its edge",
      crosses_itself: CROSSES,
      too_small: 'The road needs at least 0.01 ha',
    },
  },
}

/** Drawing a field corner by corner on the photo. */
export const drawField = {
  title: 'Draw your field',
  start: 'Click or tap each corner of your field on the map.',
  next: 'Go round your field, one corner at a time.',
  three: 'Add corners, or close the field on your first one.',
  editTitle: "Check your field's edges",
  editHint: "Pull a corner or an edge's middle to where your field ends.",
  continue: 'Continue',
  onFirst: 'On your first corner',
  closeHere: 'Tap it to close your field',
  create: (ha: string) => `Create the field, ${ha}`,
  createWait: 'Create the field',
  problem: {
    outside_farmland: "Only farmland on the land map gets support. Move the cross onto it",
    crosses_itself: "The edges can't cross each other. Move the cross",
  } satisfies Record<DrawProblem, string>,
  stopped: {
    outside_farmland: 'Your field stays on the farmland on the land map',
    crosses_itself: "The edges can't cross each other, so it stopped here",
  } satisfies Record<DrawProblem, string>,
  overlaps: (field: string) => `This takes land you already declare (${field})`,
  leaveOut: 'Leave it out',
  /** A neighbour's field: a warning, never a block. */
  neighbour: {
    label: "Neighbour's field",
    title: "Overlaps your neighbour's field",
    ask: "Your field overlaps your neighbour's. What should happen?",
    body: (ha: string) => `${ha} is claimed twice`,
    cut: 'Cut the overlap from my field',
    keep: 'Keep my boundary',
    keepNote: 'Neither field counts until the paying agency checks. You can still submit',
    cutDone: 'Overlap cut',
    cutResult: (ha: string) => `${ha} counts now`,
    keptResult: 'You kept your boundary. Neither field counts until the paying agency checks them',
    change: 'Change',
  },
  backToDrawing: 'Back to my drawing',
  tooSmall: 'A field needs at least 0.10 ha',
  metres: (m: number) => `${m} m`,
  areaSaid: (ha: string, n: number) => `${n} corners, ${ha}`,
  tools: 'Tools for drawing your field',
  undo: 'Undo',
  undoHint: 'Undo your last corner or move',
  redo: 'Redo',
  redoHint: 'Redo your last corner or move',
  reset: 'Reset',
  resetHint: 'Go back to the field as you created it',
  cornerLabel: (n: number) => `Corner ${n} of your field`,
  midLabel: (n: number) => `Middle of edge ${n}. Pull it to add a corner`,
  keys: KEYS,
}

export const proto = {
  open: 'Prototype',
  title: 'Prototype',
  signInAs: 'Persona',
  milan: 'Milan (farmer)',
  jelena: 'Jelena (advisor)',
  milanShort: 'Milan',
  jelenaShort: 'Jelena',
  reset: 'Restart from the beginning',
  jump: 'Jump to a moment',
  groups: {
    asks: 'Ask only what changed',
    no: 'When he says no',
    line: 'The line on the map',
    draw: 'Adding and drawing a field',
    incentives: 'Choosing incentives',
    submit: 'Can he submit',
    handoff: 'The handoff',
  } satisfies Record<MomentGroupId, string>,
  moments: {
    opening: 'The opening screen',
    readiness: 'The first question, nothing answered yet',
    animals: 'The herd: 41 last year, 38 today',
    changes: `The road strip on ${FIELD_NAMES.road}`,
    herd_no: 'He says 41, the registry says 38',
    road_no: 'He says the strip is still his field',
    review: `GSA's line on ${FIELD_NAMES.river}`,
    precision: 'Moving the line',
    mid_drag: 'Moving the line, mid drag',
    recovery: 'A wrong move, undone',
    consequences: 'What the line changes',
    add_field: 'Where is the new field?',
    take_farmland: 'Taking the farmland outline in one tap',
    draw_live: 'Drawing: sides and area',
    draw_outside: 'Drawing: past the farmland',
    draw_finish: 'Drawing: closing on the first corner',
    draw_lost: 'Drawing: back to my drawing',
    overlap_neighbour: "An overlap with a neighbour's field",
    incentives: "Last year's first, then the recommended",
    ready: 'Ready to submit, one thing waiting on others',
    ready_warnings: 'Ready to submit, 2 to look at',
    before_submit: 'The last check before submitting',
    receipt: 'The receipt',
    amend: 'Changing a submitted application',
    service_milan: `Milan: ${FIELD_NAMES.upper} is in his late father's name`,
    service_jelena: `Jelena: ${FIELD_NAMES.upper} arrives`,
    service_upload: 'Milan: Jelena asks for his papers',
    service_refer: 'Jelena: refer it, then the decision',
    service_outcome: 'Milan: the land registry decided',
  } satisfies Record<MomentId, string>,
  recording: 'Recording',
  taps: 'Show taps',
  size: 'Recording size',
  sizes: { window: 'Fill the window', phone: 'Phone, 390 × 844', desk: 'Desk, 1280 × 800' },
  sizesShort: { phone: 'Phone 390 × 844', desk: 'Desk 1280 × 800' },
  ownSize: "Use each moment's own size",
  frameTitle: 'GSA',
  amounts: 'Amounts in',
  currencies: { eur: 'Euros', rsd: 'Dinars' },
  hide: 'Hide this button',
  hideHint: 'Shift + Alt + H brings it back, Shift + Alt + P opens this panel',
}

export const advisor = {
  farmers: {
    title: 'Your farmers',
    none: 'Sent you nothing',
    needsYou: (n: number) => (n === 1 ? '1 needs you' : `${n} need you`),
    waiting: (n: number) => `${n} waiting on others`,
    resolved: (n: number) => `${n} resolved`,
    application: 'Application',
    openCase: 'Open the case',
  },
  tabs: { label: 'Your work', cases: 'Cases', farmers: 'Farmers' },
  view: 'Advisor view',
  title: 'Problems sent to you',
  shortcuts: [['J', 'next'], ['K', 'previous'], ['O', 'open']],
  listLabel: 'Cases',
  /** Each state names who acts next. */
  state: {
    assigned: 'Needs you',
    waiting_farmer: 'Needs the farmer',
    waiting_office: 'Referred',
    resolved: 'Resolved',
  } satisfies Record<CaseState, string>,
  /** `name` is the farmer's: on her desk he is never "you". */
  next: {
    assigned: () => 'Next: you',
    waiting_office: (_: string, office: string) => `Next: ${office}`,
    waiting_farmer: (name: string) => `Next: ${name}`,
    resolved: () => 'Resolved',
  } satisfies Record<CaseState, (name: string, office: string) => string>,
  blocks: 'Blocks submission',
  deadline: (d: string) => `Application deadline ${d}`,
  followUp: (d: string) => `Follow up on ${d} if there's no answer`,
  followUpShort: (d: string) => `Follow up ${d}`,
  /** Each kind of problem: what it is in one line, the record's side, the paper she may ask for, how it can end, what counts meanwhile. */
  kind: {
    inherited_parcel: {
      problem: `${FIELD_NAMES.upper}, still in his late father's name`,
      record: 'Land registry',
      paper: 'inheritance decision',
      outcome: { changed: 'Now in his name', kept: "Stays in his late father's name" },
      counts: '',
    },
    ownership: {
      problem: 'A bought parcel still in the name of the seller',
      record: 'Land registry',
      paper: 'sale contract',
      outcome: { changed: 'Now in the name of the farmer', kept: 'Stays in the name of the seller' },
      counts: "The parcel still counts. No change to your estimate",
    },
    bank_account: {
      problem: 'The bank closed the account for payments',
      record: 'The bank',
      paper: 'bank statement with the new account',
      outcome: { changed: 'The new account is on the register', kept: 'The old account stays on the register' },
      counts: 'No change to your estimate',
    },
    herd_count: {
      problem: 'The herd count differs from the animal registry',
      record: 'Animal registry',
      paper: 'movement papers for the animals',
      outcome: { changed: 'The registry changed its count', kept: 'The registry keeps its count' },
      counts: "The registry's number. No change to your estimate",
    },
    neighbour_overlap: {
      problem: 'A strip of land declared by two farmers',
      record: 'Land map',
      paper: 'contract for the land',
      outcome: { changed: 'The strip is with this farmer', kept: 'The strip is with the neighbour' },
      counts: 'The strip counts for neither farmer',
    },
    unreadable_receipt: {
      problem: "A receipt GSA can't read",
      record: 'Document',
      paper: 'clearer photo of the receipt',
      outcome: { changed: 'The receipt was accepted', kept: 'The receipt was not accepted' },
      counts: "The receipt doesn't count",
    },
    pigs: {
      problem: "Pigs on the animal registry he didn't declare last year",
      record: 'Animal registry',
      paper: 'movement papers for the animals',
      outcome: { changed: 'The registry changed its record', kept: 'The registry keeps its record' },
      counts: 'Nothing changes until this is answered',
    },
    crop_line: {
      problem: 'Part of a field looks different on the new photo',
      record: 'Satellite photo',
      paper: 'photo of the field',
      outcome: { changed: 'The registry changed its record', kept: 'The registry keeps its record' },
      counts: 'Nothing changes until this is answered',
    },
    road_strip: {
      problem: 'The land map marks part of his field as road',
      record: 'Land map',
      paper: 'photo of the strip',
      outcome: { changed: 'The land map was changed', kept: 'The land map stays as it is' },
      counts: 'Nothing changes until this is answered',
    },
    bought_parcel: {
      problem: "A parcel he bought isn't in his application yet",
      record: 'Land registry',
      paper: 'sale contract',
      outcome: { changed: 'The registry changed its record', kept: 'The registry keeps its record' },
      counts: 'Nothing changes until this is answered',
    },
    incentives: {
      problem: 'Needs help choosing incentives',
      record: 'Incentives',
      paper: 'photo of the papers for the incentive',
      outcome: { changed: 'The incentive is open to this farm', kept: 'The incentive is not open to this farm' },
      counts: 'Nothing changes until this is answered',
    },
  } satisfies Record<CaseKind, { problem: string; record: string; paper: string; outcome: Record<Outcome, string>; counts: string }>,
  says: (name: string) => `${name} says`,
  note: (name: string) => `From ${name}`,
  noNote: (name: string) => `${name} added no note`,
  parcelRecord: (owner: string, ha: string) => `${ha}, in the name of ${owner}, his late father`,
  allCases: 'All cases',
  parcelNow: (farmer: string, ha: string) => `${ha}, in the name of ${farmer}`,
  sees: (name: string) => `What ${name} sees`,
  willSee: (name: string) => `What ${name} will see`,
  goesTo: (who: string) => `The case goes to ${who}`,
  sentTo: (who: string) => `Sent to ${who}`,
  decisionSaved: 'Decision recorded',
  nothingLeft: 'Nothing left to do',
  undo: 'Undo',
  undoHint: 'Take back what you just did',
  empty: 'Nothing has been sent to you yet',
  act: {
    refer: (office: string) => `Refer to ${office}`,
    ask: (name: string) => `Ask ${name} for a document`,
    decided: (office: string) => `Record the decision of ${office}`,
    decidedAsk: (office: string) => `What did ${office} decide?`,
    openApp: (name: string) => `Open ${name}'s application`,
    send: 'Send',
    cancel: 'Cancel',
  },
  historyTitle: 'What happened',
  activityTitle: 'All activity on the application',
  activityMore: 'Show all activity',
  activityLess: 'Show only this case',
  historyHead: { when: 'When', who: 'Who', what: 'What' },
  otherChange: 'Changed something in the application',
  /** On this case, with who and where. */
  events: {
    send_to_jelena: () => 'Sent the problem to Jelena',
    opened: () => 'Opened the case',
    asked_farmer: (name: string) => `Asked ${name} for a document`,
    farmer_replied: () => 'Sent the document',
    take_back: () => 'Took the problem back',
    referred: (_: string, office: string) => `Referred it to ${office}`,
    owner_decided: (_: string, office: string) => `Recorded the decision of ${office}`,
  } as Record<string, (name: string, office: string) => string>,
  history: {
    take_back: 'Took a problem back from Jelena',
    answer_herd: 'Answered: herd',
    set_herd_count: 'Gave his cattle count',
    ask_record_check: 'Asked for a correction',
    answer_river: `Answered: ${FIELD_NAMES.river}`,
    set_split: `Split ${FIELD_NAMES.river}`,
    answer_road: `Answered: ${FIELD_NAMES.road}`,
    answer_pigs: 'Answered: pigs',
    choose_measures: 'Chose incentives',
    save_measure: 'Added what an incentive needs',
    undo: 'Undid his last answer',
    confirm: 'Confirmed a part',
    answer_bank: 'Answered: account',
    set_bank_account: 'Gave his account',
    attach_document: 'Attached a document',
    renew: 'Renewed active farmer status',
    sign_declarations: 'Signed the declaration',
    submit: 'Submitted the application',
    amend: 'Reopened to amend',
    discard_changes: 'Discarded his changes',
    answer_bought: 'Answered: the parcel he bought',
    answer_inherited: `Takes ${FIELD_NAMES.upper} to the land registry himself`,
    save_field: 'Added a field',
    remove_field: 'Deleted a field',
  } as Record<string, string>,
}

/** The parts of his application. */
export const steps = {
  label: 'Parts of your application',
  name: {
    details: 'Your details',
    animals: 'Animals',
    land: 'Land',
    measures: 'Incentives',
    documents: 'Documents',
    submit: 'Summary',
  } satisfies Record<StepId, string>,
  of: (i: number, n: number) => `Step ${i} of ${n}`,
  /** Under each part's name in the stepper, the open one included. */
  status: (mark: Mark, left: number, errors: number) => (mark === 'todo' ? en.readiness.headline.todo(left) : mark === 'error' ? en.readiness.headline.fix(errors) : en.mark[mark]),
  /** On the Summary, where the same fix is already listed under its own part. */
  fixIn: (step: string) => `To fix in ${step}`,
  ready: 'Ready',
  notReady: 'Not ready',
  left: (id: StepId, n: number) => {
    if (n === 0) return 'Done'
    if (id === 'land') return n === 1 ? '1 field to check' : `${n} fields to check`
    return `${n} to answer`
  },
}

export const bar = {
  label: 'Application',
  back: 'Back',
  toSummary: 'Back to summary',
  next: (task: string) => `Next: ${task}`,
}

