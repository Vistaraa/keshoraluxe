/**
 * Starter content for the CMS.
 *  - Factual guides (hallmarking, care, sizing, FAQ, journal) are published in all three languages.
 *  - Business policies and the brand story are DRAFTS with [[placeholders]] for the owner to complete;
 *    the admin refuses to publish a page while placeholders remain.
 */
type L3 = { en: string; gu?: string; hi?: string };

export interface SeedPage {
  slug: string;
  kind: "info" | "policy";
  title: L3;
  body: L3;
  seoDesc?: L3;
  isPublished: boolean;
}

// ─── Published guides ──────────────────────────────────────────────────

const certification: SeedPage = {
  slug: "certification",
  kind: "info",
  isPublished: true,
  title: { en: "Hallmark & Certification", gu: "હોલમાર્ક અને સર્ટિફિકેશન", hi: "हॉलमार्क और प्रमाणन" },
  seoDesc: {
    en: "How to read the BIS hallmark and verify the 6-digit HUID on your gold jewellery.",
    gu: "BIS હોલમાર્ક કેવી રીતે વાંચવો અને સોનાના ઘરેણાં પરનો 6 અક્ષરનો HUID કેવી રીતે ચકાસવો.",
    hi: "BIS हॉलमार्क कैसे पढ़ें और सोने के आभूषण पर 6 अक्षरों का HUID कैसे जाँचें।",
  },
  body: {
    en: `Every gold piece from Keshora Luxe is hallmarked under the Bureau of Indian Standards (BIS). A hallmark is your guarantee of purity — here is how to read it.

# The three marks

1. **BIS logo** — the triangular mark of the Bureau of Indian Standards.
2. **Purity** — the karat and fineness, for example **22K916** (91.6% gold) or **18K750** (75% gold).
3. **HUID** — a unique 6-character code (letters and numbers) given to that one piece.

# Verify your HUID

- Install the **BIS CARE** app (Android / iOS).
- Choose **Verify HUID** and enter the 6-character code on your jewellery.
- The app shows the jeweller's registration, the article type and the purity recorded for that code.

# Purity at a glance

| Karat | Fineness | Gold content |
|---|---|---|
| 24K | 999 | 99.9% |
| 22K | 916 | 91.6% |
| 18K | 750 | 75.0% |
| 14K | 585 | 58.5% |

The HUID is also printed on your GST invoice and shown in the specifications of each product on this website.`,
    gu: `કેશોરા લક્ઝનું દરેક સોનાનું ઘરેણું ભારતીય માનક બ્યુરો (BIS) હેઠળ હોલમાર્ક થયેલું છે. હોલમાર્ક શુદ્ધતાની તમારી ખાતરી છે — તેને આ રીતે વાંચો.

# ત્રણ નિશાન

1. **BIS લોગો** — ભારતીય માનક બ્યુરોનું ત્રિકોણ નિશાન.
2. **શુદ્ધતા** — કેરેટ અને ફાઇનનેસ, જેમ કે **22K916** (91.6% સોનું) અથવા **18K750** (75% સોનું).
3. **HUID** — એ જ ઘરેણાને અપાયેલો 6 અક્ષરનો અનોખો કોડ (અક્ષર અને આંકડા).

# તમારો HUID ચકાસો

- **BIS CARE** એપ ઇન્સ્ટોલ કરો (Android / iOS).
- **Verify HUID** પસંદ કરો અને ઘરેણા પરનો 6 અક્ષરનો કોડ લખો.
- એપ એ કોડ માટે નોંધાયેલ ઝવેરીની નોંધણી, ઘરેણાનો પ્રકાર અને શુદ્ધતા બતાવે છે.

# શુદ્ધતા એક નજરે

| કેરેટ | ફાઇનનેસ | સોનાનું પ્રમાણ |
|---|---|---|
| 24K | 999 | 99.9% |
| 22K | 916 | 91.6% |
| 18K | 750 | 75.0% |
| 14K | 585 | 58.5% |

HUID તમારા GST ઇન્વૉઇસ પર અને આ વેબસાઇટ પર દરેક ઘરેણાની વિગતોમાં પણ દેખાય છે.`,
    hi: `केशोरा लक्स का हर सोने का आभूषण भारतीय मानक ब्यूरो (BIS) के अंतर्गत हॉलमार्क है। हॉलमार्क शुद्धता की आपकी गारंटी है — इसे ऐसे पढ़ें।

# तीन निशान

1. **BIS लोगो** — भारतीय मानक ब्यूरो का त्रिकोण निशान।
2. **शुद्धता** — कैरेट और फ़ाइननेस, जैसे **22K916** (91.6% सोना) या **18K750** (75% सोना)।
3. **HUID** — उसी एक आभूषण को दिया गया 6 अक्षरों का अनोखा कोड (अक्षर और अंक)।

# अपना HUID जाँचें

- **BIS CARE** ऐप इंस्टॉल करें (Android / iOS)।
- **Verify HUID** चुनें और आभूषण पर लिखा 6 अक्षरों का कोड डालें।
- ऐप उस कोड के लिए दर्ज जौहरी का पंजीकरण, आभूषण का प्रकार और शुद्धता दिखाता है।

# शुद्धता एक नज़र में

| कैरेट | फ़ाइननेस | सोने की मात्रा |
|---|---|---|
| 24K | 999 | 99.9% |
| 22K | 916 | 91.6% |
| 18K | 750 | 75.0% |
| 14K | 585 | 58.5% |

HUID आपके GST इनवॉइस पर और इस वेबसाइट पर हर आभूषण के विवरण में भी दिखता है।`,
  },
};

const care: SeedPage = {
  slug: "jewellery-care",
  kind: "info",
  isPublished: true,
  title: { en: "Jewellery Care", gu: "ઘરેણાંની સંભાળ", hi: "आभूषण की देखभाल" },
  seoDesc: {
    en: "Simple ways to keep gold, kundan, polki and pearl jewellery beautiful for generations.",
    gu: "સોનું, કુંદન, પોલકી અને મોતીના ઘરેણાંને પેઢીઓ સુધી સુંદર રાખવાની સરળ રીતો.",
    hi: "सोना, कुंदन, पोल्की और मोती के आभूषणों को पीढ़ियों तक सुंदर रखने के आसान तरीके।",
  },
  body: {
    en: `Heirloom jewellery lasts generations when it is cared for gently.

# Everyday habits

- Put jewellery on **last** — after perfume, hairspray and make-up — and take it off first.
- Remove it before bathing, swimming, exercise or cooking.
- Wipe each piece with a soft, dry cotton or muslin cloth after wearing.

# Storing

- Keep pieces **separately** in soft pouches or a lined box so they don't scratch each other.
- Store kundan, polki and pearl pieces flat, away from sunlight and moisture.
- A silica-gel sachet in the box helps keep humidity away.

# Kundan, polki & meenakari

- Never soak them in water or use liquid cleaners — the foil and setting can be damaged.
- Clean only with a soft dry brush or cloth.

# Pearls

- Pearls are soft: avoid perfume and keep them away from other jewellery.
- Wipe with a slightly damp cloth and let them dry flat before storing.

For deep cleaning, polishing or repairs, bring your piece to us and our karigars will take care of it.`,
    gu: `વારસાના ઘરેણાંની નરમાશથી સંભાળ રાખો તો તે પેઢીઓ સુધી ટકે છે.

# રોજની ટેવ

- ઘરેણાં **છેલ્લે** પહેરો — પરફ્યુમ, હેરસ્પ્રે અને મેકઅપ પછી — અને સૌથી પહેલાં કાઢો.
- નહાતા, તરતા, કસરત કે રસોઈ પહેલાં ઘરેણાં કાઢી લો.
- પહેર્યા પછી દરેક ઘરેણાને નરમ, સૂકા સુતરાઉ કે મલમલના કપડાથી લૂછો.

# સાચવવા

- દરેક ઘરેણું નરમ પાઉચ અથવા અસ્તરવાળા બૉક્સમાં **અલગ** રાખો જેથી એકબીજા પર ઘસરકા ન પડે.
- કુંદન, પોલકી અને મોતીના ઘરેણાં સપાટ, તડકા અને ભેજથી દૂર રાખો.
- બૉક્સમાં સિલિકા-જેલનું પાઉચ ભેજ દૂર રાખે છે.

# કુંદન, પોલકી અને મીનાકારી

- પાણીમાં ક્યારેય ન પલાળો અને પ્રવાહી ક્લીનર ન વાપરો — ફોઇલ અને જડતરને નુકસાન થઈ શકે.
- ફક્ત નરમ સૂકા બ્રશ કે કપડાથી સાફ કરો.

# મોતી

- મોતી નરમ હોય છે: પરફ્યુમથી બચાવો અને બીજા ઘરેણાંથી દૂર રાખો.
- થોડા ભીના કપડાથી લૂછો અને સાચવતા પહેલાં સપાટ સૂકવવા દો.

ઊંડી સફાઈ, પૉલિશ કે સમારકામ માટે ઘરેણું અમારી પાસે લાવો, અમારા કારીગરો સંભાળ લેશે.`,
    hi: `विरासत के आभूषण कोमलता से सँभाले जाएँ तो पीढ़ियों तक चलते हैं।

# रोज़ की आदतें

- आभूषण **सबसे आख़िर** में पहनें — परफ़्यूम, हेयरस्प्रे और मेकअप के बाद — और सबसे पहले उतारें।
- नहाने, तैरने, व्यायाम या खाना बनाने से पहले आभूषण उतार दें।
- पहनने के बाद हर आभूषण को मुलायम, सूखे सूती या मलमल के कपड़े से पोंछें।

# रखना

- हर आभूषण को मुलायम थैली या अस्तर वाले डिब्बे में **अलग** रखें ताकि एक-दूसरे पर खरोंच न पड़े।
- कुंदन, पोल्की और मोती के आभूषण सपाट, धूप और नमी से दूर रखें।
- डिब्बे में सिलिका-जेल का पैकेट नमी दूर रखता है।

# कुंदन, पोल्की और मीनाकारी

- इन्हें कभी पानी में न भिगोएँ और तरल क्लीनर न लगाएँ — फ़ॉइल और जड़ाई को नुकसान हो सकता है।
- केवल मुलायम सूखे ब्रश या कपड़े से साफ़ करें।

# मोती

- मोती नाज़ुक होते हैं: परफ़्यूम से बचाएँ और दूसरे आभूषणों से दूर रखें।
- हल्के गीले कपड़े से पोंछें और रखने से पहले सपाट सूखने दें।

गहरी सफ़ाई, पॉलिश या मरम्मत के लिए आभूषण हमारे पास लाएँ, हमारे कारीगर ध्यान रखेंगे।`,
  },
};

// Standard Indian bangle sizes: "2.4" means 2 + 4/16 inch inner diameter.
const bangleRows = [
  ["2.2", "2⅛″", "54.0"],
  ["2.4", "2¼″", "57.2"],
  ["2.6", "2⅜″", "60.3"],
  ["2.8", "2½″", "63.5"],
  ["2.10", "2⅝″", "66.7"],
]
  .map((r) => `| ${r.join(" | ")} |`)
  .join("\n");

const ringRows = [14, 15, 16, 17, 18, 19, 20, 21, 22]
  .map((d) => `| ${d.toFixed(1)} | ${(Math.PI * d).toFixed(1)} |`)
  .join("\n");

const sizeGuide: SeedPage = {
  slug: "size-guide",
  kind: "info",
  isPublished: true,
  title: { en: "Size Guide", gu: "સાઇઝ ગાઇડ", hi: "साइज़ गाइड" },
  seoDesc: {
    en: "Measure your ring and bangle size at home, with standard Indian bangle sizes.",
    gu: "ઘરે વીંટી અને બંગડીનું માપ લો, પ્રમાણભૂત ભારતીય બંગડી માપ સાથે.",
    hi: "घर पर अंगूठी और चूड़ी का साइज़ मापें, मानक भारतीय चूड़ी साइज़ के साथ।",
  },
  body: {
    en: `# Bangles & kada

Measure the inside width of a bangle that fits you well, across the widest part.

| Size | Inner diameter | mm |
|---|---|---|
${bangleRows}

# Rings

1. Wrap a thin strip of paper or thread around the base of your finger.
2. Mark where it meets and measure the length in millimetres — this is the **circumference**.
3. Or measure the inside of a ring that fits you — this is the **diameter**.

| Inner diameter (mm) | Circumference (mm) |
|---|---|
${ringRows}

Measure at the end of the day, when fingers are slightly larger. Send us your measurement on WhatsApp and we'll confirm the right size before making your piece.`,
    gu: `# બંગડી અને કડા

તમને બરાબર આવતી બંગડીની અંદરની પહોળાઈ, સૌથી પહોળા ભાગેથી માપો.

| માપ | અંદરનો વ્યાસ | મિમી |
|---|---|---|
${bangleRows}

# વીંટી

1. આંગળીના મૂળ પાસે કાગળની પાતળી પટ્ટી કે દોરો વીંટાળો.
2. જ્યાં મળે ત્યાં નિશાન કરો અને લંબાઈ મિલિમીટરમાં માપો — આ **પરિઘ** છે.
3. અથવા તમને આવતી વીંટીની અંદરનું માપ લો — આ **વ્યાસ** છે.

| અંદરનો વ્યાસ (મિમી) | પરિઘ (મિમી) |
|---|---|
${ringRows}

દિવસના અંતે માપો, જ્યારે આંગળી થોડી મોટી હોય. તમારું માપ WhatsApp પર મોકલો, ઘરેણું બનાવતા પહેલાં અમે સાચી સાઇઝ નક્કી કરીશું.`,
    hi: `# चूड़ियाँ और कड़ा

अच्छी तरह आने वाली चूड़ी की भीतरी चौड़ाई, सबसे चौड़े हिस्से से मापें।

| साइज़ | भीतरी व्यास | मिमी |
|---|---|---|
${bangleRows}

# अंगूठी

1. उँगली के निचले हिस्से पर काग़ज़ की पतली पट्टी या धागा लपेटें।
2. जहाँ मिले वहाँ निशान लगाएँ और लंबाई मिलीमीटर में मापें — यह **परिधि** है।
3. या आपको आने वाली अंगूठी का भीतरी माप लें — यह **व्यास** है।

| भीतरी व्यास (मिमी) | परिधि (मिमी) |
|---|---|
${ringRows}

दिन के अंत में मापें, जब उँगलियाँ थोड़ी बड़ी होती हैं। अपना माप WhatsApp पर भेजें, आभूषण बनाने से पहले हम सही साइज़ पक्का करेंगे।`,
  },
};

// ─── Drafts for the owner ──────────────────────────────────────────────

const draft = (slug: string, kind: "info" | "policy", title: string, body: string): SeedPage => ({
  slug,
  kind,
  isPublished: false,
  title: { en: title },
  body: { en: body },
});

const DRAFT_NOTE = "> Draft — replace every highlighted [[placeholder]] with your own details, then publish.";

export const PAGES: SeedPage[] = [
  certification,
  care,
  sizeGuide,
  draft(
    "about",
    "info",
    "Our Story",
    `${DRAFT_NOTE}

Keshora Luxe began in [[city]] in [[year]], when [[founder name(s)]] [[how the business started]].

Today our workshop of [[number]] karigars creates [[what you are known for — e.g. kundan bridal sets, temple jewellery]] for families across [[regions you serve]].

[[A personal note from the founder about what Keshora means to you.]]`,
  ),
  draft(
    "shipping",
    "policy",
    "Shipping Policy",
    `${DRAFT_NOTE}

# Where we ship
We deliver to [[all serviceable PIN codes in India / list of regions]].

# Dispatch time
Ready pieces are dispatched within [[number]] working days of your order. Made-to-order pieces take [[number]] working days.

# Shipping charges
Shipping is [[free on all orders / free above ₹amount]]. Every parcel is fully insured until it is delivered.

# Delivery
Parcels are sent with [[courier partners]]. A signature and OTP may be required at delivery. You will receive tracking details by WhatsApp and email, and can track any time on our [Track Order](/track) page.

# Damaged or tampered parcels
Please do not accept a parcel whose seal is broken. Contact us within [[number]] hours of delivery at [[phone / WhatsApp]].`,
  ),
  draft(
    "returns",
    "policy",
    "Returns & Exchange",
    `${DRAFT_NOTE}

# Return window
You can request a return within [[number]] days of delivery from your order page in My Account.

# Conditions
- The piece must be unused, in its original condition and packaging, with the invoice and certificates.
- [[Items that cannot be returned — e.g. customised, engraved or resized pieces, nose pins, earrings for hygiene reasons]].

# How returns work
1. Request the return from your order page.
2. We arrange a [[free / paid]] insured pickup within [[number]] working days.
3. Our team checks the piece within [[number]] working days of receiving it.

# Refunds
Approved refunds are made to the original payment method within [[number]] working days. Cash-on-delivery orders are refunded by [[bank transfer / UPI]]. [[Any deductions, e.g. making charges or shipping]].

# Exchange
[[Your exchange terms — e.g. exchange for another design at the current gold rate]].`,
  ),
  draft(
    "buyback",
    "policy",
    "Lifetime Exchange & Buyback",
    `${DRAFT_NOTE}

# Lifetime exchange
Exchange any Keshora gold jewellery for a new piece at [[percentage]]% of the gold value at the day's rate. [[Treatment of making charges and stones]].

# Buyback
Sell back Keshora gold jewellery for [[percentage]]% of the gold value at the day's rate, paid by [[bank transfer / cheque]] within [[number]] working days.

# What to bring
- The original invoice
- A government photo ID
- [[Certificates for diamonds / polki, if any]]

Stones, polki and kundan are valued [[how they are valued]].`,
  ),
  draft(
    "cancellation",
    "policy",
    "Cancellation Policy",
    `${DRAFT_NOTE}

- Orders can be cancelled [[before dispatch / within number hours]] by contacting us at [[phone / WhatsApp]].
- Made-to-order and customised pieces [[can / cannot]] be cancelled once production has started.
- Refunds for cancelled online payments are made to the original payment method within [[number]] working days.`,
  ),
  draft(
    "privacy",
    "policy",
    "Privacy Policy",
    `${DRAFT_NOTE}

[[Legal business name]] ("Keshora Luxe", "we") respects your privacy. This policy explains what we collect on this website and why.

# What we collect
- **Mobile number** — to sign you in with a one-time code and to send order updates.
- **Name, delivery address, email and GSTIN (optional)** — to deliver your order and issue GST invoices.
- **Order and payment details** — payments are processed by Razorpay; we never see or store your card or bank details.
- **Enquiries and appointment requests** you send us.

# Cookies
We use only essential cookies: to keep you signed in and to remember your cart. Your wishlist is stored on your own device. [[Analytics or marketing cookies, if you add any later]].

# Who we share it with
Only with service providers needed to run your order: payment (Razorpay), delivery ([[courier partners]]), SMS / WhatsApp / email messaging, and hosting. We do not sell your data.

# Your choices
You can update your details in My Account or ask us to delete your account by writing to [[email]]. We keep invoices for as long as tax law requires.

# Contact
[[Grievance officer name]], [[email]], [[address]].`,
  ),
  draft(
    "terms",
    "policy",
    "Terms & Conditions",
    `${DRAFT_NOTE}

These terms apply to purchases on this website, operated by [[legal business name]], [[address]], GSTIN [[GSTIN]].

# Prices
Gold-rate prices are calculated from the metal rate set by our store each day, plus making charges, stones and GST, as shown in the price breakup. The price is confirmed when you place your order; if the rate changes before you pay, you will be asked to review the new total.

# Product details
Weights are measured on calibrated scales; small variations of up to [[number]] grams may occur in handmade pieces. Photographs are representative and colours may vary slightly between screens.

# Orders
We may cancel an order and refund it in full if a piece becomes unavailable or a pricing error occurs.

# Governing law
These terms are governed by the laws of India. Courts at [[city]] have jurisdiction.`,
  ),
];

// ─── FAQ ───────────────────────────────────────────────────────────────

export const FAQS: { category: string; showOnHome: boolean; question: L3; answer: L3 }[] = [
  {
    category: "pricing",
    showOnHome: true,
    question: { en: "How are your prices calculated?", gu: "તમારી કિંમત કેવી રીતે ગણાય છે?", hi: "आपकी कीमत कैसे तय होती है?" },
    answer: {
      en: "Each price is net gold weight × today's rate for that purity, plus making charges, any stones and GST. You can see the full breakup on every product page.",
      gu: "દરેક કિંમત = નેટ સોનાનું વજન × એ શુદ્ધતાનો આજનો ભાવ, વત્તા ઘડામણ, નંગ અને GST. દરેક ઘરેણાના પાના પર સંપૂર્ણ વિગત જોઈ શકો છો.",
      hi: "हर कीमत = नेट सोने का वज़न × उस शुद्धता का आज का भाव, साथ में गढ़ाई, नग और GST। हर आभूषण के पृष्ठ पर पूरा विवरण देख सकते हैं।",
    },
  },
  {
    category: "pricing",
    showOnHome: true,
    question: { en: "Why does the price change from day to day?", gu: "કિંમત રોજ કેમ બદલાય છે?", hi: "कीमत रोज़ क्यों बदलती है?" },
    answer: {
      en: "Gold prices move every day. Our website uses the rate set by our store each morning, so the price you see is today's price.",
      gu: "સોનાનો ભાવ રોજ બદલાય છે. અમારી વેબસાઇટ દરરોજ સવારે સ્ટોરે નક્કી કરેલો ભાવ વાપરે છે, એટલે તમે જે કિંમત જુઓ છો તે આજની કિંમત છે.",
      hi: "सोने का भाव रोज़ बदलता है। हमारी वेबसाइट हर सुबह स्टोर द्वारा तय भाव का उपयोग करती है, इसलिए आप जो कीमत देखते हैं वह आज की कीमत है।",
    },
  },
  {
    category: "pricing",
    showOnHome: true,
    question: { en: "What does “Price on request” mean?", gu: "“કિંમત માટે પૂછો” નો અર્થ શું છે?", hi: "“कीमत के लिए पूछें” का क्या अर्थ है?" },
    answer: {
      en: "Some bridal and made-to-order pieces are priced individually. Message us on WhatsApp and we'll share today's price and making time.",
      gu: "કેટલાક બ્રાઇડલ અને ઓર્ડર પર બનતા ઘરેણાંની કિંમત અલગથી નક્કી થાય છે. WhatsApp પર સંદેશ મોકલો, અમે આજની કિંમત અને બનાવવાનો સમય જણાવીશું.",
      hi: "कुछ ब्राइडल और ऑर्डर पर बनने वाले आभूषणों की कीमत अलग से तय होती है। WhatsApp पर संदेश भेजें, हम आज की कीमत और बनने का समय बताएँगे।",
    },
  },
  {
    category: "quality",
    showOnHome: true,
    question: { en: "Is all your gold hallmarked?", gu: "શું તમારું બધું સોનું હોલમાર્ક છે?", hi: "क्या आपका सारा सोना हॉलमार्क है?" },
    answer: {
      en: "Yes. Every gold piece carries a BIS hallmark and a unique HUID number that you can verify on the BIS Care app. See our [Hallmark & Certification](/certification) guide.",
      gu: "હા. દરેક સોનાના ઘરેણા પર BIS હોલમાર્ક અને અનોખો HUID નંબર હોય છે, જે તમે BIS Care એપ પર ચકાસી શકો છો. અમારી [હોલમાર્ક અને સર્ટિફિકેશન](/certification) માહિતી જુઓ.",
      hi: "हाँ। हर सोने के आभूषण पर BIS हॉलमार्क और एक अनोखा HUID नंबर होता है, जिसे आप BIS Care ऐप पर जाँच सकते हैं। हमारी [हॉलमार्क और प्रमाणन](/certification) जानकारी देखें।",
    },
  },
  {
    category: "orders",
    showOnHome: true,
    question: { en: "Can I see the jewellery before buying?", gu: "ખરીદતા પહેલાં ઘરેણાં જોઈ શકું?", hi: "क्या खरीदने से पहले आभूषण देख सकते हैं?" },
    answer: {
      en: "Of course. [Book a store visit or a video call](/appointment) and we will keep your chosen pieces ready.",
      gu: "ચોક્કસ. [સ્ટોર મુલાકાત અથવા વિડિયો કૉલ બુક કરો](/appointment), અમે તમારી પસંદગી તૈયાર રાખીશું.",
      hi: "ज़रूर। [स्टोर विज़िट या वीडियो कॉल बुक करें](/appointment), हम आपकी पसंद तैयार रखेंगे।",
    },
  },
  {
    category: "orders",
    showOnHome: false,
    question: { en: "How do I track my order?", gu: "મારો ઓર્ડર કેવી રીતે ટ્રૅક કરું?", hi: "मैं अपना ऑर्डर कैसे ट्रैक करूँ?" },
    answer: {
      en: "We send the courier and tracking number by WhatsApp and email when your order ships. You can also enter your order number and mobile number on the [Track Order](/track) page.",
      gu: "ઓર્ડર મોકલાય ત્યારે અમે કુરિયર અને ટ્રૅકિંગ નંબર WhatsApp અને ઇમેઇલથી મોકલીએ છીએ. તમે [ઓર્ડર ટ્રૅક કરો](/track) પાના પર ઓર્ડર નંબર અને મોબાઇલ નંબર લખીને પણ જોઈ શકો છો.",
      hi: "ऑर्डर भेजे जाने पर हम कूरियर और ट्रैकिंग नंबर WhatsApp और ईमेल से भेजते हैं। आप [ऑर्डर ट्रैक करें](/track) पृष्ठ पर ऑर्डर नंबर और मोबाइल नंबर डालकर भी देख सकते हैं।",
    },
  },
  {
    category: "orders",
    showOnHome: false,
    question: { en: "Is it safe to pay online?", gu: "ઓનલાઇન ચૂકવણી સુરક્ષિત છે?", hi: "क्या ऑनलाइन भुगतान सुरक्षित है?" },
    answer: {
      en: "Yes. Payments are processed by Razorpay over a secure connection. We never see or store your card or bank details.",
      gu: "હા. ચુકવણી Razorpay દ્વારા સુરક્ષિત જોડાણ પર થાય છે. અમે તમારા કાર્ડ કે બેંકની વિગતો ક્યારેય જોતા કે સાચવતા નથી.",
      hi: "हाँ। भुगतान Razorpay द्वारा सुरक्षित कनेक्शन पर होता है। हम आपके कार्ड या बैंक का विवरण कभी नहीं देखते या रखते।",
    },
  },
  {
    category: "general",
    showOnHome: false,
    question: { en: "How do I find my ring or bangle size?", gu: "મારી વીંટી કે બંગડીનું માપ કેવી રીતે જાણું?", hi: "मैं अपनी अंगूठी या चूड़ी का साइज़ कैसे जानूँ?" },
    answer: {
      en: "Follow our [Size Guide](/size-guide) to measure at home, or send us your measurement on WhatsApp and we'll confirm it.",
      gu: "ઘરે માપ લેવા અમારી [સાઇઝ ગાઇડ](/size-guide) જુઓ, અથવા તમારું માપ WhatsApp પર મોકલો, અમે પુષ્ટિ કરીશું.",
      hi: "घर पर मापने के लिए हमारी [साइज़ गाइड](/size-guide) देखें, या अपना माप WhatsApp पर भेजें, हम पुष्टि करेंगे।",
    },
  },
];

// ─── Journal ───────────────────────────────────────────────────────────

export const POSTS: { slug: string; title: L3; excerpt: L3; body: L3; cover: string }[] = [
  {
    slug: "kundan-vs-polki",
    cover: "/media/library/necklaces/kundan-set-mirror.webp",
    title: { en: "Kundan and Polki: What's the Difference?", gu: "કુંદન અને પોલકી: શું ફરક છે?", hi: "कुंदन और पोल्की: क्या अंतर है?" },
    excerpt: {
      en: "Two of India's most treasured jewellery traditions often look alike. Here is how to tell them apart.",
      gu: "ભારતની બે સૌથી કિંમતી ઘરેણાં પરંપરાઓ ઘણીવાર સરખી દેખાય છે. તેમને આ રીતે ઓળખો.",
      hi: "भारत की दो सबसे क़ीमती आभूषण परंपराएँ अक्सर एक जैसी दिखती हैं। इन्हें ऐसे पहचानें।",
    },
    body: {
      en: `Kundan and polki are both rooted in the royal courts of Rajasthan and the Mughal era, and both are favourites for bridal jewellery. They are often mentioned together — but they are not the same thing.

# Kundan is a technique

**Kundan** is a way of *setting* stones. Highly refined gold foil is pressed around each stone to hold it in place, building a smooth gold frame without claws. Kundan pieces are usually set with glass or coloured stones, which keeps them lighter on the pocket.

# Polki is a stone

**Polki** is an uncut, unpolished natural diamond, kept close to its raw form. It has a soft, warm glow rather than the sharp sparkle of a cut diamond. Polki is often set using the kundan technique, which is why the two are confused.

# How to tell them apart

| | Kundan | Polki |
|---|---|---|
| What it is | Setting technique | Uncut natural diamond |
| Stones | Glass or gemstones | Diamonds |
| Look | Bright, colourful | Soft, earthy shine |
| Value | Lower | Higher |

# Look at the back

Both styles are often finished with **meenakari** — coloured enamel — on the reverse, so the piece is beautiful from both sides.

Want to see them side by side? [Book an appointment](/appointment) and we'll bring out both.`,
      gu: `કુંદન અને પોલકી બંને રાજસ્થાનના રાજદરબાર અને મુઘલ યુગમાં મૂળ ધરાવે છે, અને બંને બ્રાઇડલ ઘરેણાં માટે પ્રિય છે. તેમનો ઉલ્લેખ સાથે થાય છે — પણ બંને એક નથી.

# કુંદન એક કળા છે

**કુંદન** નંગ *જડવાની* રીત છે. ખૂબ શુદ્ધ સોનાનું ફોઇલ દરેક નંગની આસપાસ દબાવીને તેને જકડવામાં આવે છે, જેથી પાંખિયા વગરની સુંવાળી સોનેરી ફ્રેમ બને. કુંદનમાં સામાન્ય રીતે કાચ કે રંગીન નંગ જડાય છે, તેથી તે ખિસ્સાને હળવું પડે છે.

# પોલકી એક નંગ છે

**પોલકી** એ કાપ્યા કે પૉલિશ કર્યા વગરનો કુદરતી હીરો છે, જે તેના મૂળ રૂપની નજીક રાખવામાં આવે છે. તેમાં કાપેલા હીરા જેવી તીખી ચમકને બદલે નરમ, હૂંફાળી ઝગમગ હોય છે. પોલકી ઘણીવાર કુંદનની રીતથી જડાય છે, તેથી બંને વચ્ચે ગૂંચવણ થાય છે.

# બંનેને કેવી રીતે ઓળખવા

| | કુંદન | પોલકી |
|---|---|---|
| શું છે | જડવાની કળા | અનકટ કુદરતી હીરો |
| નંગ | કાચ કે રત્ન | હીરા |
| દેખાવ | ચમકદાર, રંગીન | નરમ, કુદરતી ચમક |
| કિંમત | ઓછી | વધુ |

# પાછળની બાજુ જુઓ

બંને શૈલીમાં ઘણીવાર પાછળની બાજુ **મીનાકારી** — રંગીન મીનો — હોય છે, જેથી ઘરેણું બંને બાજુથી સુંદર લાગે.

બંનેને સાથે જોવા છે? [એપોઇન્ટમેન્ટ બુક કરો](/appointment), અમે બંને બતાવીશું.`,
      hi: `कुंदन और पोल्की दोनों की जड़ें राजस्थान के राजदरबारों और मुग़ल काल में हैं, और दोनों ब्राइडल आभूषणों के लिए पसंदीदा हैं। इनका ज़िक्र साथ होता है — पर ये एक नहीं हैं।

# कुंदन एक तकनीक है

**कुंदन** नग *जड़ने* का तरीका है। बेहद शुद्ध सोने की पन्नी हर नग के चारों ओर दबाकर उसे थामा जाता है, जिससे बिना पंजों का चिकना सुनहरा फ़्रेम बनता है। कुंदन में आमतौर पर काँच या रंगीन नग जड़े जाते हैं, इसलिए यह जेब पर हल्का पड़ता है।

# पोल्की एक नग है

**पोल्की** बिना कटा, बिना पॉलिश किया प्राकृतिक हीरा है, जिसे उसके मूल रूप के क़रीब रखा जाता है। इसमें कटे हीरे जैसी तीखी चमक के बजाय नरम, गर्म आभा होती है। पोल्की अक्सर कुंदन तकनीक से जड़ा जाता है, इसलिए दोनों में भ्रम होता है।

# दोनों को कैसे पहचानें

| | कुंदन | पोल्की |
|---|---|---|
| क्या है | जड़ाई की तकनीक | बिना कटा प्राकृतिक हीरा |
| नग | काँच या रत्न | हीरे |
| रूप | चमकीला, रंगीन | नरम, प्राकृतिक चमक |
| मूल्य | कम | अधिक |

# पीछे की ओर देखें

दोनों शैलियों में अक्सर पीछे की ओर **मीनाकारी** — रंगीन मीना — होती है, ताकि आभूषण दोनों ओर से सुंदर लगे।

दोनों को साथ देखना है? [अपॉइंटमेंट बुक करें](/appointment), हम दोनों दिखाएँगे।`,
    },
  },
];
