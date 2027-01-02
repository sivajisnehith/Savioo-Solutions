// What each recording says, turn by turn. Every word lines up with a start time in captions.ts.
interface Turn {
  readonly speaker: "Savioo" | "Customer";
  readonly text: string;
  readonly translation: string;
}
const classes: readonly Turn[] = [
  {
    speaker: "Savioo",
    text: "హలో, నమస్తే అండి, బైజూస్ నుంచి కాల్ చేస్తున్నాను.",
    translation: "Hello, I’m calling from Byju’s.",
  },
  { speaker: "Customer", text: "ఆ, చెప్పండి.", translation: "Yes, go on." },
  {
    speaker: "Savioo",
    text: "మా వెబ్సైట్లో పిల్లల ఆన్లైన్ క్లాసుల కోసం డీటెయిల్స్ ఇచ్చారు కదా, దాని గురించే కాల్ చేశాను. ఒక 2 నిమిషాలు మాట్లాడొచ్చా?",
    translation:
      "You left your details on our website for children’s online classes. Can we talk for two minutes?",
  },
  {
    speaker: "Customer",
    text: "ఆ, మాట్లాడొచ్చు. మా బాబు 8వ క్లాస్ అండి. మ్యాథ్స్, సైన్స్ లో కొంచెం వీక్ గా ఉన్నాడు. అందుకే మంచి ఆన్లైన్ క్లాసులు ఏమైనా ఉన్నాయేమో అని చూస్తున్నా.",
    translation:
      "Sure. My son is in class 8 and a little weak in maths and science, so I’m looking for good online classes.",
  },
  {
    speaker: "Savioo",
    text: "ఓకే అండి, బాబుకి స్కూల్లో చెప్పేది అర్థం కావట్లేదా? లేకపోతే మార్కులు తక్కువ వస్తున్నాయా?",
    translation: "Is he not following the lessons, or are his marks low?",
  },
  {
    speaker: "Customer",
    text: "రెండు అండి. చదవమంటే చదువుతాడు, కానీ కొన్ని కాన్సెప్ట్స్ అర్థం అవ్వడానికి చాలా టైం పడుతుంది.",
    translation:
      "Both. He studies when told to, but some concepts take him a long time.",
  },
  {
    speaker: "Savioo",
    text: "ఓకే, అర్థమైంది. అంటే బాబుకి తన స్పీడ్ లో ఈజీగా అర్థమయ్యేలా చెప్పాలి. అంతే కదా? తెలుగు మీడియమా, ఇంగ్లీష్ మీడియమా?",
    translation:
      "I see. He needs it explained simply, at his own speed, right? Telugu medium or English medium?",
  },
  {
    speaker: "Customer",
    text: "ఇంగ్లీష్ మీడియం అండి. ఫీజ్ ఎంత అవుతుందో కూడా చెప్పండి.",
    translation: "English medium. Tell me what the fees are, too.",
  },
  {
    speaker: "Savioo",
    text: "ఫీజు, క్లాసుల డీటెయిల్స్ అన్నీ మా అడ్వైజర్ చెప్తారండి. మీకు ఒక డెమో కూడా పెట్టిస్తాను. రేపు సాయంత్రం మాట్లాడటం కుదురుతుందా?",
    translation:
      "Our adviser will explain the fees and classes, and I’ll arrange a demo. Can you talk tomorrow evening?",
  },
  {
    speaker: "Customer",
    text: "ఆ, కుదురుతుంది. సాయంత్రం 6 తర్వాత కాల్ చేయండి.",
    translation: "Yes. Call after 6 in the evening.",
  },
  {
    speaker: "Savioo",
    text: "సరే అండి, 6 తర్వాతే కాల్ చేస్తాం. థాంక్యూ అండి.",
    translation: "Sure, we’ll call after 6. Thank you.",
  },
];

const homeHelp: readonly Turn[] = [
  {
    speaker: "Savioo",
    text: "నమస్కారం, ప్రాంటో నుండి ఆటోమేటెడ్ కాల్. మీ ఎంక్వైరీ గురించి ఒక నిమిషం మాట్లాడవచ్చా?",
    translation:
      "Hello, this is an automated call from Pronto. Can we talk for a minute about your enquiry?",
  },
  {
    speaker: "Savioo",
    text: "హలో, వినిపిస్తుందా?",
    translation: "Hello, can you hear me?",
  },
  {
    speaker: "Savioo",
    text: "6 గంటల ముందు క్యాన్సిల్ చేస్తే ఫుల్ రీఫండ్, 3 నుండి 6 గంటల మధ్య 50%, 3 గంటలలోపు రీఫండ్ రాదు.",
    translation:
      "Full refund if you cancel 6 hours before, 50% between 3 and 6 hours, and none within 3 hours.",
  },
  {
    speaker: "Savioo",
    text: "6 గంటలు ముందు క్యాన్సిల్ చేస్తే ఫుల్ రీఫండ్, 3 నుండి 6 గంటల మధ్య 50%.",
    translation:
      "Full refund if you cancel 6 hours before, and 50% between 3 and 6 hours.",
  },
  {
    speaker: "Savioo",
    text: "ఎన్ని గంటలు హెల్ప్ కావాలి? 30 నిమిషాల నుండి 3 గంటల వరకు బండల్స్ ఉన్నాయి.",
    translation:
      "How many hours of help do you need? Bundles run from 30 minutes to 3 hours.",
  },
  {
    speaker: "Savioo",
    text: "2 గంటల బండల్ కి ఈ టెస్ట్ కోసం శాంపిల్ ప్రైస్ ₹329. ఇంకా ఏమైనా తెలుసుకోవాలా?",
    translation:
      "The sample price for a 2-hour bundle in this test is ₹329. Anything else you’d like to know?",
  },
  {
    speaker: "Savioo",
    text: "సరే అండి, మీ టైం కి థాంక్యూ.",
    translation: "All right, thank you for your time.",
  },
];

export const scripts = { classes, kavitha: homeHelp } as const;

export const voiceScripts = {
  "divya.mp3": { script: "classes", about: "Online classes enquiry" },
  "ramya.mp3": { script: "classes", about: "Online classes enquiry" },
  "sindhu.mp3": { script: "classes", about: "Online classes enquiry" },
  "kavitha.mp3": { script: "kavitha", about: "Home help enquiry" },
  "bhavani.mp3": { script: "classes", about: "Online classes enquiry" },
} as const;
