// All tekst i spillet. Bare data, ingen logikk.

// Åpningen: Oslo S, romjulskveld.
export const intro = [
  { who: 'Forteller', text: 'Oslo S, en kveld i romjula. Togene er innstilt. Det er stemningen også.' },
  { who: 'Forteller', text: 'Dette er Naomi. Hun er 27 år, skattepliktig og helt sikker på at hun er katt.' },
  { who: 'Naomi', text: 'Mjau.' },
  { who: 'Forteller', text: 'Uttalen er god. Resten av verden er ikke overbevist.' },
  { who: 'Naomi', text: 'Det lukter bikkje her. Bikkje og boblejakke.' },
  { who: 'Naomi', text: 'Hunder har jeg ingenting imot. Det er de i den andre enden av båndet.' },
  { who: 'Forteller', text: 'Bak henne går Roger. Ingen vet hvorfor. Ikke Roger heller.' },
  { who: 'Forteller', text: 'Foran tretigeren sitter stasjonskatten Mons. Han har ventet på noen. Ikke henne, akkurat.' },
];

// Samtalen med Mons. Linja med fx: 'bite' er selve bittet.
export const bite = [
  { who: 'Mons', text: 'Du sitter på plassen min.' },
  { who: 'Naomi', text: 'Jeg står.' },
  { who: 'Mons', text: 'Da står du på plassen min.' },
  { who: 'Naomi', text: 'Vi er samme art. Vi kan dele.' },
  { who: 'Mons', text: 'Ørene dine er fra en nettbutikk.' },
  { who: 'Naomi', text: 'De er en del av meg.' },
  { who: 'Mons', text: 'Halen henger i et belte, jenta mi.' },
  { who: 'Naomi', text: 'Alle har noe de henger i.' },
  { who: 'Mons', text: 'Nitten år på denne stasjonen. Jeg har sett alt. Kom nærmere, så skal du få noe.' },
  { who: 'Mons', text: 'Haps.', fx: 'bite' },
  { who: 'Naomi', text: 'Au! Du bet meg!' },
  { who: 'Mons', text: 'Det kalles opplæring. Du får ikke kursbevis.' },
  { who: 'Naomi', text: 'Jeg hører en mus i Drammen.' },
  { who: 'Mons', text: 'Da sitter det. Nå er du farlig. Prøv å ikke være flau samtidig.' },
];

// Rett etter bittet: planen legges.
export const afterBite = [
  { who: 'Naomi', text: 'Det klør i fingrene. Og i moralen.' },
  { who: 'Mons', text: 'Hva har du tenkt å bruke det til?' },
  { who: 'Naomi', text: 'Jeg skal ta livet av alle som eier hund.' },
  { who: 'Mons', text: 'Alle?' },
  { who: 'Naomi', text: 'Jeg begynner med de seks i hallen. Man må være realistisk.' },
  { who: 'Mons', text: 'Og bikkjene?' },
  { who: 'Naomi', text: 'Ikke et hår. De er ofre. De har blitt kalt «vovsen» i årevis.' },
  { who: 'Mons', text: 'Seks bånd, altså. Gå stille. Og ikke kom tilbake med noe som logrer.' },
];

// Seks eiere er borte. Porten til perrongen åpnes.
export const questDone = [
  { who: 'Naomi', text: 'Seks bånd. Null angrer.' },
  { who: 'Pus', text: 'Hele kiosken snakker om det! Altså, jeg snakker om det. I kiosken.' },
  { who: 'Pus', text: 'Og nå har Østkanten Hundelag fått vite det. Formannen står på perrongen. Han har med referat.' },
  { who: 'Naomi', text: 'Hvorfor følger disse hundene etter meg?' },
  { who: 'Pus', text: 'De tror du er sjefen.' },
  { who: 'Naomi', text: 'Gå hjem. Dere har ikke noe hjem. Det var et poeng med det.' },
];

// Formannen på perrongen.
export const bossIntro = [
  { who: 'Formannen', text: 'Stopp der. Hunder skal gå i bånd på perrongen. Det samme gjelder deg.' },
  { who: 'Naomi', text: 'Bikkje-Bjarne.' },
  { who: 'Formannen', text: 'Formann Bikkje-Bjarne. Gjenvalgt ved akklamasjon ni ganger. Ingen andre møtte.' },
  { who: 'Formannen', text: 'Hils på Paragraf, Vedtekt og Protokoll. De er meget godt trent.' },
  { who: 'Naomi', text: 'De ser slitne ut.' },
  { who: 'Formannen', text: 'De har vært på årsmøte.' },
  { who: 'Naomi', text: 'Da er dette en redningsaksjon.' },
];

// Én liten replikkveksling for hvert treff på formannen.
export const bossHits = [
  [
    { who: 'Formannen', text: 'Au! Det der må føres i protokollen!' },
    { who: 'Naomi', text: 'Protokollen kom nettopp bort til meg og la seg.' },
  ],
  [
    { who: 'Formannen', text: 'Jeg krever votering!' },
    { who: 'Naomi', text: 'Vedtekt har stemt. Med labbene.' },
  ],
  [
    { who: 'Formannen', text: 'Paragraf … også du?' },
    { who: 'Formannen', text: 'Da … erklærer jeg møtet … for hevet.' },
    { who: 'Naomi', text: 'Eventuelt?' },
    { who: 'Forteller', text: 'Det var ingenting under eventuelt.' },
  ],
];

// Slutten: hun er blitt det hun jaktet på.
export const ending = [
  { who: 'Naomi', text: 'Ferdig. Ikke én hundeeier igjen på hele Oslo S.' },
  { who: 'Mons', text: 'Se bak deg.' },
  { who: 'Naomi', text: 'Nei.' },
  { who: 'Mons', text: 'De sitter pent. Alle sammen. De venter på kommando.' },
  { who: 'Naomi', text: 'De er ikke mine. De er bare med meg. Hele tida. Overalt.' },
  { who: 'Mons', text: 'Og Roger?' },
  { who: 'Naomi', text: 'Hvem?' },
  { who: 'Mons', text: 'Har du gitt bikkjene navn?' },
  { who: 'Naomi', text: '… Bare de som spurte.' },
  { who: 'Mons', text: 'Nitten år på stasjonen. Jeg vet hva vi kaller sånne som deg.' },
  { who: 'Naomi', text: 'Ikke si det.' },
  { who: 'Mons', text: 'Hundemenneske.' },
  { who: 'Forteller', text: 'Øverst på lista over hundeeiere i Oslo sto det nå et nytt navn.' },
  { who: 'Forteller', text: 'Naomi leste det to ganger. Så gikk hun tur. Det var noen som måtte.' },
];

// Første oppdrag.
export const quest = {
  title: 'Seks bånd skal ryke',
  steps: [
    { id: 'mons', text: 'Snakk med stasjonskatten Mons' },
    { id: 'hunt', text: 'Ta livet av hundeeierne i hallen', count: 6 },
    { id: 'gate', text: 'Gå gjennom porten til perrongen' },
    { id: 'boss', text: 'Oppløs Østkanten Hundelag. Start med formannen' },
    { id: 'end', text: 'Ikke se deg tilbake' },
  ],
};

// Hundeeierne. lure = svar når Naomi snakker til dem, alarm = når de skjønner det, last = siste ord.
export const owners = [
  {
    id: 'pelsfrue', name: 'Fru Bolette Mink', title: 'Enke etter eget ønske', dog: 'puddelen Baron',
    lure: 'Snakker De til meg? Uten avtale?',
    alarm: 'Vakt! Det er en person her!',
    last: 'Ikke på pelsen …',
  },
  {
    id: 'turgaer', name: 'Torstein Tursti', title: 'Har gått Besseggen 14 ganger. Spør ham', dog: 'elghunden Kvist',
    lure: 'Hei, hei! Hei på deg! Skal du langt?',
    alarm: 'Snu i tide! Snu i tide!',
    last: 'Det var … dårlig merket.',
  },
  {
    id: 'hipster', name: 'Sindre Surdeig', title: 'Baker for mye', dog: 'mopsen Kimchi',
    lure: 'Kule ører. Er de brukt?',
    alarm: 'Dette er ikke ironisk lenger!',
    last: 'Noen må … mate surdeigen …',
  },
  {
    id: 'jogger', name: 'Jørn Intervall', title: 'Løper fra noe. Vet ikke hva', dog: 'vorstehhunden Puls',
    lure: 'Kan ikke stoppe! Jo. Tretti sekunder.',
    alarm: 'Ny makspuls! Ny makspuls!',
    last: 'Stopp … klokka …',
  },
  {
    id: 'morfar', name: 'Morfar Odd', title: 'Skulle bare hente noen på toget i 1994', dog: 'dachsen Pølse',
    lure: 'Er det deg, Berit? Du har fått ører.',
    alarm: 'Nå blir jeg sint! Hvor la jeg stokken?',
    last: 'Ja ja. Det var på tide.',
  },
  {
    id: 'influenser', name: 'Emilie Ringlys', title: '41 000 følgere. Ingen venner', dog: 'spisshunden Rabattkode',
    lure: 'Åååh, er du et samarbeid?',
    alarm: 'Dette har jeg ikke godkjent!',
    last: 'Fikk du … med … vinkelen?',
  },
  {
    id: 'blomsterdame', name: 'Solveig Nellik', title: 'Selger blomster til folk som har glemt noe', dog: 'spanielen Tulipan',
    lure: 'Trenger du blomster, kjære? Hvem er det som er død?',
    alarm: 'Hjelp! Hun tråkker i julestjernene!',
    last: 'Ingen blomster. Det er … så dyrt …',
  },
  {
    id: 'konsulent', name: 'Preben Synergi', title: 'Seniorrådgiver i å gi råd', dog: 'labradoren Excel',
    lure: 'Kan vi ta det over en kaffe? I mars?',
    alarm: 'Dette ligger utenfor scope!',
    last: 'Vi tar det … offline …',
  },
];

// Folk som bare skal hjem. Ingen hund, ingen fare.
export const commuterLines = [
  'Buss for tog. Selvfølgelig.',
  'Unnskyld, er du i kø?',
  'Jeg har ikke hund. Jeg bare sier det.',
  'Neste avgang er i fjor.',
  'Så fine ører. Er det noe med jobben?',
  'Er det signalfeil, eller er det bare meg?',
  'Jeg har ventet så lenge at jeg har byttet parti.',
  'Ikke øyekontakt. Ikke øyekontakt.',
  'Sånn er romjula. Alle er litt rare.',
  'Var det en pelsdott? Sa den noe?',
  'Fire hundre kroner for en skolebolle.',
];

// Vekterne på stasjonen.
export const guardLines = [
  'Hallo! Ingen klatring på inventaret!',
  'Har du billett til den halen?',
  'Du der! Med ørene!',
  'Jeg får ikke betalt nok til dette.',
  'Sitt! … Unnskyld. Vane.',
  'Det var bare en katt. En veldig stor katt. Ferdig.',
  'Jeg skriver «uvær» i rapporten.',
  'Stopp, eller jeg ringer noen som kan løpe!',
];

// Spilltips fra kioskkatten.
export const pusHints = [
  'Snik med Shift, vennen. Bikkjer hører alt. Eierne deres hører bare seg selv.',
  'Trykk F, så ser du som en katt. Hundeeiere lyser. Det er selvgodheten.',
  'Snakk til dem med Q. De elsker å bli snakket til. Så kommer de bort, helt alene.',
  'Pappesker! Trykk E og sett deg oppi. Ingen leter i en eske. Vakta har prøvd, han fikk ikke plass.',
  'Står det noe på en kant? E. Dytt. Du er katt, du trenger ingen grunn.',
  'Dødsspranget er mellomrom. Kom bakfra. Forfra er bare å hoppe på folk.',
  'Maling virker på mennesker. De tror det betyr at du er glad i dem.',
  'Blir du oppdaget, så løp rundt et hjørne og gjør noe uinteressant. Vakta mister tråden.',
  'Ikke ta pendlerne! De har det vondt nok.',
  'Du har ni liv. Jeg brukte tre av mine på pølsevarmeren.',
  'De løse bikkjene følger etter deg. Det går over. Det går ikke over.',
];

// Naomi rett etter et drap.
export const naomiKillLines = [
  'Mjau. Som i: ferdig.',
  'Avlivet på en human måte. Nesten.',
  'Nå skal jeg slikke meg på hånda i ti minutter.',
  'Båndtvangen er opphevet.',
  'Jeg la den på matta. Det er en gave.',
  'Ingen kommentar. Pus.',
  'Det var ikke personlig. Det var instinkt. Litt personlig.',
  'Én hund mindre som må høre på podkast.',
  'Jeg lander alltid på beina. Det gjorde ikke du.',
  'Og så strekker vi oss.',
];

// Når en frigitt hund begynner å følge etter.
export const dogFollowLines = [
  'Nei. Gå bort. Du er fri.',
  'Ikke logre til meg.',
  'Jeg reddet deg. Det betyr ikke at vi er noe.',
  'Slutt å se på meg som om jeg har pølse.',
  'Sitt. … Hvorfor virket det?',
  'Jeg er katt. Les rommet.',
  'Hvis noen spør, kjenner vi hverandre ikke.',
  'Du sikler på halen min.',
];

// Hodene på hylla i hittegodset.
export const lostLines = [
  'Unnskyld, er det noen som har sett kroppen min? Beige kåpe.',
  'Jeg har stått her i tjue minutter. Stått er feil ord.',
  'Kan noen klø meg på nesa?',
  'De sa jeg måtte ha legitimasjon for å hente meg selv.',
  'Jeg ligger ved siden av en paraply. Den er bedre selskap.',
  'Hvem passer hunden nå? Hun? Hun med halen?',
  'Etter tre måneder går vi på auksjon.',
  'Endelig litt ro i skuldrene.',
];

// Én stolt linje per nivå. Nøkkelen er nivået.
export const levelLines = {
  2: 'Klørne sitter. Neglesalongen er oppsagt.',
  3: 'Noe rører seg i halsen. Det er ambisjoner.',
  4: 'Garn er ikke lenger en hobby.',
  5: 'Du maler. Folk smiler. Det er deres siste feil.',
  6: 'Naomi er offisielt farlig. Mons later som han ikke bryr seg.',
};

// Når Naomi tar en som ikke har hund.
export const wrongKill = [
  'Ingen hund. Bare et menneske. Dette blir pinlig.',
  'Feil person. Beklager. Ingen erfaringspoeng for det der.',
  'Det var en pendler. De er fredet.',
  'Mons ser på deg. Mons er skuffet. Mons er alltid skuffet, men nå mer.',
];

// Roger følger etter. Han gjør ingenting, og sier nesten like mye.
export const rogerLines = ['…', 'Ok.', 'Mm.', 'Jeg bare står her, jeg.', 'Så du det der? Ikke jeg heller.', 'Skal vi hjem snart?', 'Jeg vasket håret i oktober.', 'Er det pølse her?', 'Jeg holder vakt. Tror jeg.', 'Fin hale.'];
