import type {
  ConversationScenario,
  ListeningLesson,
  ReadingPassage,
} from '@/types/domain';

export const SPEAKING_SOUND_GUIDES = [
  {
    id: 'snd-v-w',
    sound: 'V vs W',
    examples: ['very / well', 'vest / west', 'vine / wine'],
    teGuide: '"V" పలికేటప్పుడు పై పళ్లు కింది పెదవిని తాకాలి. "W" పలికేటప్పుడు పెదవులు గుండ్రంగా (ఓ ఆకారంలో) ఉండాలి.',
    hiGuide: '"V" में ऊपर के दाँत निचले होंठ को छूते हैं। "W" में होंठ गोल बनते हैं।',
  },
  {
    id: 'snd-th',
    sound: 'TH (/θ/ and /ð/)',
    examples: ['think / thank', 'this / that', 'mother / brother'],
    teGuide: 'తెలుగులోని "థ" కంటే మృదువుగా నాలుకను పై పళ్ల మధ్య ఉంచి గాలిని బయటకు వదులుతూ "think" అనాలి.',
    hiGuide: '"think" में जीभ दाँतों के बीच हल्के से रखकर हवा बाहर छोड़ते हुए बोलें।',
  },
  {
    id: 'snd-silent',
    sound: 'Silent Letters',
    examples: ['listen (silent t)', 'honest (silent h)', 'know (silent k)', 'write (silent w)'],
    teGuide: 'కొన్ని ఇంగ్లీష్ పదాలలో రాసే అక్షరం పలకము: "listen" → లిసన్, "honest" → ఆనెస్ట్.',
    hiGuide: 'कुछ अंग्रेज़ी शब्दों में कुछ अक्षर लिखे जाते हैं पर बोले नहीं जाते: "listen" → लिसन, "honest" → ऑनेस्ट।',
  },
  {
    id: 'snd-short-long',
    sound: 'Short /ɪ/ vs Long /iː/',
    examples: ['ship / sheep', 'sit / seat', 'live / leave'],
    teGuide: '"sit" చిన్న "ఇ" శబ్దం. "seat" పొడవైన "ఈ" శబ్దం.',
    hiGuide: '"sit" में छोटी "इ" ध्वनि है, जबकि "seat" में लंबी "ई" ध्वनि है।',
  },
];

export const CONVERSATION_SCENARIOS: ConversationScenario[] = [
  {
    id: 'conv-intro',
    title: 'Introducing Yourself',
    teTitle: 'మిమ్మల్ని మీరు పరిచయం చేసుకోవడం',
    level: 'A1',
    context: 'Meeting a new classmate or colleague for the first time.',
    teContext: 'కొత్త స్నేహితుడిని లేదా సహోద్యోగిని మొదటిసారి కలవడం.',
    vocabulary: [
      { en: 'pleased to meet you', te: 'మిమ్మల్ని కలవడం ఆనందంగా ఉంది', hi: 'आपसे मिलकर खुशी हुई' },
      { en: 'currently', te: 'ప్రస్తుతం', hi: 'वर्तमान में' },
    ],
    turns: [
      {
        speaker: 'A',
        en: 'Hello! My name is Kiran. What is your name?',
        te: 'హలో! నా పేరు కిరణ్. మీ పేరు ఏమిటి?',
        hi: 'नमस्ते! मेरा नाम किरण है। आपका नाम क्या है?',
        pronunciation: 'huh-LOH! my naym iz KEE-run.',
        alternatives: ['Hi, I’m Kiran. May I know your name?'],
      },
      {
        speaker: 'B',
        en: 'Hi Kiran, I am Ravi. Nice to meet you!',
        te: 'హాయ్ కిరణ్, నేను రవి. మిమ్మల్ని కలవడం సంతోషంగా ఉంది!',
        hi: 'हाय किरण, मैं रवि हूँ। आपसे मिलकर अच्छा लगा!',
        alternatives: ['Pleased to meet you, Kiran.'],
      },
      {
        speaker: 'A',
        en: 'Where are you from, Ravi?',
        te: 'రవి, మీది ఏ ఊరు?',
        hi: 'रवि, आप कहाँ से हैं?',
      },
      {
        speaker: 'B',
        en: 'I am from Vijayawada. Currently, I am studying computer science.',
        te: 'నాది విజయవాడ. ప్రస్తుతం నేను కంప్యూటర్ సైన్స్ చదువుతున్నాను.',
        hi: 'मैं विजयवाड़ा से हूँ। वर्तमान में मैं कंप्यूटर साइंस पढ़ रहा हूँ।',
      },
    ],
  },
  {
    id: 'conv-shopping',
    title: 'Shopping at a Store',
    teTitle: 'దుకాణంలో కొనుగోలు చేయడం',
    level: 'A2',
    context: 'Asking about price, size, and payment options.',
    teContext: 'ధర, సైజు మరియు చెల్లింపు విధానం గురించి అడగడం.',
    vocabulary: [
      { en: 'how much', te: 'ఎంత', hi: 'कितना' },
      { en: 'discount', te: 'తగ్గింపు', hi: 'छूट' },
      { en: 'receipt', te: 'రసీదు', hi: 'रसीद' },
    ],
    turns: [
      {
        speaker: 'Customer',
        en: 'Excuse me, how much does this notebook cost?',
        te: 'క్షమించండి, ఈ నోట్‌బుక్ ధర ఎంత?',
        hi: 'माफ़ कीजिए, इस नोटबुक की कीमत कितनी है?',
      },
      {
        speaker: 'Shopkeeper',
        en: 'It costs 120 rupees.',
        te: 'దీని ధర 120 రూపాయలు.',
        hi: 'इसकी कीमत 120 रुपये है।',
      },
      {
        speaker: 'Customer',
        en: 'Do you accept UPI payment? Can I get a receipt?',
        te: 'మీరు UPI పేమెంట్ తీసుకుంటారా? నాకు రసీదు ఇస్తారా?',
        hi: 'क्या आप UPI भुगतान स्वीकार करते हैं? क्या मुझे रसीद मिल सकती है?',
      },
      {
        speaker: 'Shopkeeper',
        en: 'Yes, please scan the QR code here. Here is your receipt.',
        te: 'అవును, దయచేసి ఇక్కడ ఉన్న QR కోడ్‌ను స్కాన్ చేయండి. ఇదిగో మీ రసీదు.',
        hi: 'हाँ, कृपया यहाँ QR कोड स्कैन करें। यह रही आपकी रसीद।',
      },
    ],
  },
  {
    id: 'conv-directions',
    title: 'Asking for Directions',
    teTitle: 'దారి అడగడం',
    level: 'A2',
    context: 'Finding the railway station in a new city.',
    teContext: 'కొత్త నగరంలో రైల్వే స్టేషన్‌కు దారి అడగడం.',
    vocabulary: [
      { en: 'straight', te: 'నేరుగా', hi: 'सीधे' },
      { en: 'corner', te: 'మూల', hi: 'कोना' },
      { en: 'opposite', te: 'ఎదురుగా', hi: 'सामने' },
    ],
    turns: [
      {
        speaker: 'Traveler',
        en: 'Excuse me, could you tell me the way to the railway station?',
        te: 'క్షమించండి, రైల్వే స్టేషన్‌కు దారి చెప్పగలరా?',
        hi: 'माफ़ कीजिए, क्या आप मुझे रेलवे स्टेशन का रास्ता बता सकते हैं?',
      },
      {
        speaker: 'Local',
        en: 'Go straight for two blocks, then turn right at the bank.',
        te: 'రెండు బ్లాకులు నేరుగా వెళ్లి, బ్యాంకు వద్ద కుడివైపుకు తిరగండి.',
        hi: 'दो ब्लॉक सीधे जाएँ, फिर बैंक के पास दाएँ मुड़ें।',
      },
      {
        speaker: 'Traveler',
        en: 'How long will it take to walk there?',
        te: 'అక్కడికి నడిచి వెళ్లడానికి ఎంత సమయం పడుతుంది?',
        hi: 'वहाँ पैदल पहुँचने में कितना समय लगेगा?',
      },
      {
        speaker: 'Local',
        en: 'About ten minutes. You will see it opposite the park.',
        te: 'సుమారు పది నిమిషాలు. పార్కుకు ఎదురుగా అది కనిపిస్తుంది.',
        hi: 'लगभग दस मिनट। वह आपको पार्क के सामने दिखेगा।',
      },
    ],
  },
  {
    id: 'conv-restaurant',
    title: 'Ordering at a Restaurant',
    teTitle: 'రెస్టారెంట్‌లో ఆర్డర్ చేయడం',
    level: 'A2',
    context: 'Ordering food politely and requesting the bill.',
    teContext: 'మర్యాదగా ఆహారం ఆర్డర్ చేయడం మరియు బిల్లు అడగడం.',
    vocabulary: [
      { en: 'menu', te: 'మెనూ కార్డ్', hi: 'मेनू' },
      { en: 'bill / check', te: 'బిల్లు', hi: 'बिल' },
    ],
    turns: [
      {
        speaker: 'Waiter',
        en: 'Welcome! What would you like to order today?',
        te: 'స్వాగతం! ఈరోజు మీరు ఏమి ఆర్డర్ చేయాలనుకుంటున్నారు?',
        hi: 'स्वागत है! आज आप क्या ऑर्डर करना चाहेंगे?',
      },
      {
        speaker: 'Guest',
        en: 'Could I have two masala dosas and a cup of tea, please?',
        te: 'దయచేసి నాకు రెండు మసాలా దోసలు మరియు ఒక కప్పు టీ ఇస్తారా?',
        hi: 'कृपया क्या मुझे दो मसाला डोसा और एक कप चाय मिल सकती है?',
        alternatives: ['I’ll take two masala dosas and one tea, please.'],
      },
      {
        speaker: 'Guest',
        en: 'Excuse me, could we have the bill, please?',
        te: 'క్షమించండి, మాకు బిల్లు ఇస్తారా?',
        hi: 'माफ़ कीजिए, क्या हमें बिल मिल सकता है?',
      },
    ],
  },
  {
    id: 'conv-interview',
    title: 'Job Interview Basics',
    teTitle: 'ఉద్యోగ ఇంటర్వ్యూ ప్రాథమిక సంభాషణ',
    level: 'B2',
    context: 'Answering "Tell me about yourself" clearly and professionally.',
    teContext: '"మీ గురించి చెప్పండి" అనే ప్రశ్నకు స్పష్టంగా సమాధానం ఇవ్వడం.',
    vocabulary: [
      { en: 'strength', te: 'బలం / ప్రతిభ', hi: 'ताक़त / खूबी' },
      { en: 'experience', te: 'అనుభవం', hi: 'अनुभव' },
      { en: 'responsibility', te: 'బాధ్యత', hi: 'ज़िम्मेदारी' },
    ],
    turns: [
      {
        speaker: 'Interviewer',
        en: 'Tell me a little about yourself.',
        te: 'మీ గురించి కొంచెం చెప్పండి.',
        hi: 'अपने बारे में कुछ बताइए।',
      },
      {
        speaker: 'Candidate',
        en: 'I graduated in computer science and have worked on web applications for one year. I enjoy solving practical problems and learning new tools.',
        te: 'నేను కంప్యూటర్ సైన్స్‌లో పట్టభద్రుడనయ్యాను మరియు ఒక సంవత్సరం వెబ్ అప్లికేషన్లపై పనిచేశాను. ఆచరణాత్మక సమస్యలను పరిష్కరించడం మరియు కొత్త సాధనాలు నేర్చుకోవడం నాకు ఇష్టం.',
        hi: 'मैंने कंप्यूटर साइंस में स्नातक किया है और एक साल वेब एप्लिकेशन पर काम किया है। मुझे व्यावहारिक समस्याएँ हल करना और नए टूल सीखना पसंद है।',
      },
      {
        speaker: 'Interviewer',
        en: 'What is one of your biggest strengths?',
        te: 'మీ అతిపెద్ద బలాలలో ఒకటి ఏమిటి?',
        hi: 'आपकी सबसे बड़ी खूबियों में से एक क्या है?',
      },
      {
        speaker: 'Candidate',
        en: 'I am consistent and communicate clearly with my team to finish tasks on time.',
        te: 'నేను నిరంతర శ్రద్ధతో పనిచేస్తాను మరియు పనులను సమయానికి పూర్తి చేయడానికి నా బృందంతో స్పష్టంగా మాట్లాడతాను.',
        hi: 'मैं लगातार मेहनत करता हूँ और समय पर काम पूरा करने के लिए अपनी टीम के साथ स्पष्ट संवाद करता हूँ।',
      },
    ],
  },
  {
    id: 'conv-phone',
    title: 'Professional Phone Call',
    teTitle: 'వృత్తిపరమైన ఫోన్ సంభాషణ',
    level: 'B1',
    context: 'Scheduling or confirming an appointment politely.',
    teContext: 'అపాయింట్‌మెంట్‌ను మర్యాదగా నిర్ణయించడం లేదా నిర్ధారించడం.',
    vocabulary: [
      { en: 'appointment', te: 'అపాయింట్‌మెంట్ / భేటీ సమయం', hi: 'मुलाक़ात का समय' },
      { en: 'available', te: 'అందుబాటులో ఉన్న', hi: 'उपलब्ध' },
    ],
    turns: [
      {
        speaker: 'Caller',
        en: 'Good afternoon. May I speak with Ms. Anitha, please?',
        te: 'శుభ మధ్యాహ్నం. దయచేసి నేను శ్రీమతి అనిత గారితో మాట్లాడవచ్చా?',
        hi: 'नमस्कार। कृपया क्या मैं सुश्री अनिता से बात कर सकता हूँ?',
      },
      {
        speaker: 'Receptionist',
        en: 'She is in a meeting right now. Would you like to leave a message?',
        te: 'ఆమె ప్రస్తుతం మీటింగ్‌లో ఉన్నారు. మీరు ఏదైనా సందేశం ఇవ్వాలనుకుంటున్నారా?',
        hi: 'वे अभी एक मीटिंग में हैं। क्या आप कोई संदेश छोड़ना चाहेंगे?',
      },
      {
        speaker: 'Caller',
        en: 'Yes, please ask her to call me back after 4 PM regarding tomorrow’s interview.',
        te: 'అవును, రేపటి ఇంటర్వ్యూ గురించి సాయంత్రం 4 గంటల తర్వాత నాకు తిరిగి కాల్ చేయమని చెప్పండి.',
        hi: 'जी हाँ, कृपया उनसे कहिएगा कि कल के साक्षात्कार के बारे में शाम 4 बजे के बाद मुझे वापस कॉल करें।',
      },
    ],
  },
];

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'read-morning',
    title: 'A Peaceful Morning Walk',
    teTitle: 'ప్రశాంతమైన ఉదయపు నడక',
    level: 'A1',
    kind: 'story',
    body: [
      'Every morning, Lakshmi wakes up at six o’clock. She drinks a glass of warm water and goes for a walk in the park near her house.',
      'The air is fresh and cool. Birds sing in the tall green trees. She meets her friend Sita there, and they walk together for thirty minutes.',
      'While walking, they practice speaking simple English sentences. After coming home, Lakshmi feels energetic and ready to study.',
    ],
    teSummary: 'లక్ష్మి ప్రతిరోజూ ఉదయం 6 గంటలకు నిద్రలేచి పార్కులో తన స్నేహితురాలు సీతతో కలిసి నడుస్తుంది. నడిచేటప్పుడు వారు చిన్న ఇంగ్లీష్ వాక్యాలను సాధన చేస్తారు.',
    vocabulary: [
      { en: 'fresh', te: 'తాజా', hi: 'ताज़ा' },
      { en: 'energetic', te: 'ఉత్సాహంగా', hi: 'ऊर्जावान' },
      { en: 'together', te: 'కలిసి', hi: 'साथ में' },
    ],
    quiz: [
      {
        id: 'rq-1',
        type: 'mcq',
        difficulty: 'A1',
        topic: 'Reading Comprehension',
        prompt: 'What time does Lakshmi wake up?',
        options: ['5 o’clock', '6 o’clock', '7 o’clock', '8 o’clock'],
        correctAnswer: '6 o’clock',
        teExplanation: 'కథలో "Lakshmi wakes up at six o’clock" అని స్పష్టంగా ఉంది.',
        enExplanation: 'The first sentence states that she wakes up at six o’clock.',
      },
      {
        id: 'rq-2',
        type: 'mcq',
        difficulty: 'A1',
        topic: 'Reading Comprehension',
        prompt: 'What do Lakshmi and Sita practice while walking?',
        options: ['Cooking', 'Painting', 'Simple English sentences', 'Math'],
        correctAnswer: 'Simple English sentences',
        teExplanation: 'వారు నడుస్తున్నప్పుడు "simple English sentences" మాట్లాడటం సాధన చేస్తారు.',
        enExplanation: 'The final paragraph mentions they practice speaking simple English sentences.',
      },
    ],
  },
  {
    id: 'read-habits',
    title: 'Small Habits, Big Results',
    teTitle: 'చిన్న అలవాట్లు, పెద్ద ఫలితాలు',
    level: 'B1',
    kind: 'article',
    body: [
      'Many learners try to memorize hundreds of English words in a single weekend, only to forget them a week later. Sustainable fluency rarely comes from sudden bursts of effort.',
      'Instead, studying for fifteen focused minutes every day creates stronger memory pathways. When you review a word before you forget it, your brain stores it for a much longer time.',
      'Combining listening, speaking aloud, and writing your own short sentences turns passive vocabulary into active communication.',
    ],
    teSummary: 'ఒకేసారి వందల పదాలు బట్టీ పట్టడం కంటే రోజుకు 15 నిమిషాలు శ్రద్ధగా అభ్యసించడం, సమయానికి రివైజ్ చేయడం వల్ల ఇంగ్లీష్ శాశ్వతంగా గుర్తుంటుంది.',
    vocabulary: [
      { en: 'sustainable', te: 'నిలకడగా కొనసాగగల', hi: 'टिकाऊ / निरंतर' },
      { en: 'fluency', te: 'ధారళమైన భాషా నైపుణ్యం', hi: 'धाराप्रवाह बोलने की क्षमता' },
      { en: 'passive vocabulary', te: 'అర్థమయ్యే కానీ తక్కువగా వాడే పదాలు', hi: 'समझ आने वाले लेकिन कम उपयोग किए जाने वाले शब्द' },
    ],
    quiz: [
      {
        id: 'rq-3',
        type: 'mcq',
        difficulty: 'B1',
        topic: 'Reading Comprehension',
        prompt: 'What does the article recommend instead of weekend cramming?',
        options: [
          'Stopping practice completely',
          'Studying 15 focused minutes every day',
          'Only reading dictionaries',
          'Avoiding speaking aloud',
        ],
        correctAnswer: 'Studying 15 focused minutes every day',
        teExplanation: 'రోజుకు 15 నిమిషాలు ఏకాగ్రతతో అభ్యసించడం మెరుగైన జ్ఞాపకశక్తిని ఏర్పరుస్తుందని వ్యాసం చెబుతోంది.',
        enExplanation: 'The second paragraph recommends fifteen focused minutes daily.',
      },
    ],
  },
];

export const LISTENING_LESSONS: ListeningLesson[] = [
  {
    id: 'lis-daily-routine',
    title: 'Talking About a Daily Routine',
    teTitle: 'రోజువారీ దినచర్య గురించి మాట్లాడటం',
    level: 'A1',
    transcript:
      'Hello, my name is Arjun. On weekdays, I wake up at seven in the morning. I have breakfast with my family and leave for college at eight thirty. In the evening, I spend twenty minutes practicing English vocabulary. Before dinner, I review the words I saved yesterday.',
    teExplanation: 'ఈ చిన్న ఆడియోలో అర్జున్ తన ఉదయం నుండి సాయంత్రం వరకు రోజువారీ దినచర్యను Simple Present tense లో వివరిస్తున్నాడు.',
    vocabulary: [
      { en: 'weekdays', te: 'వారపు పని రోజులు', hi: 'सप्ताह के कार्य दिवस' },
      { en: 'review', te: 'మళ్ళీ చదివి గుర్తు చేసుకోవడం', hi: 'दोहराना' },
    ],
    quiz: [
      {
        id: 'lq-1',
        type: 'mcq',
        difficulty: 'A1',
        topic: 'Listening Comprehension',
        prompt: 'What time does Arjun leave for college?',
        options: ['7:00 AM', '8:00 AM', '8:30 AM', '9:00 AM'],
        correctAnswer: '8:30 AM',
        teExplanation: '"leave for college at eight thirty" అని అర్జున్ చెప్పాడు.',
        enExplanation: 'Arjun says he leaves for college at eight thirty.',
      },
      {
        id: 'lq-2',
        type: 'mcq',
        difficulty: 'A1',
        topic: 'Listening Comprehension',
        prompt: 'How many minutes does he spend practicing English in the evening?',
        options: ['10 minutes', '20 minutes', '40 minutes', '60 minutes'],
        correctAnswer: '20 minutes',
        teExplanation: 'సాయంత్రం అతను "twenty minutes" ఇంగ్లీష్ పదజాలాన్ని సాధన చేస్తాడు.',
        enExplanation: 'He spends twenty minutes practicing English vocabulary.',
      },
    ],
  },
  {
    id: 'lis-meeting',
    title: 'Confirming a Meeting Time',
    teTitle: 'మీటింగ్ సమయాన్ని నిర్ధారించడం',
    level: 'B1',
    transcript:
      'Hi Priya, this is Suresh calling from the project team. Our weekly review meeting has been moved from Tuesday morning to Wednesday at two in the afternoon. Please bring the updated design notes. Let me know if the new time works for you.',
    teExplanation: 'ఇక్కడ సురేష్ ఒక ఆఫీసు మీటింగ్ మంగళవారం ఉదయం నుండి బుధవారం మధ్యాహ్నం 2 గంటలకు మారిందని మర్యాదగా తెలియజేస్తున్నాడు.',
    vocabulary: [
      { en: 'moved to', te: 'మార్చబడింది', hi: 'बदल दिया गया' },
      { en: 'updated', te: 'తాజాగా సవరించిన', hi: 'अपडेट किया गया' },
    ],
    quiz: [
      {
        id: 'lq-3',
        type: 'mcq',
        difficulty: 'B1',
        topic: 'Listening Comprehension',
        prompt: 'When is the new meeting time?',
        options: [
          'Tuesday morning',
          'Wednesday at 2 PM',
          'Thursday at 10 AM',
          'Friday afternoon',
        ],
        correctAnswer: 'Wednesday at 2 PM',
        teExplanation: 'మీటింగ్ బుధవారం మధ్యాహ్నం 2 గంటలకు మార్చబడింది.',
        enExplanation: 'The call states the meeting moved to Wednesday at two in the afternoon.',
      },
    ],
  },
];

export const WRITING_PROMPTS = [
  {
    id: 'wp-intro',
    title: 'Introduce Yourself (5 sentences)',
    teHint: 'మీ పేరు, ఊరు, చదువు లేదా పని, మీ హాబీలు మరియు ఇంగ్లీష్ ఎందుకు నేర్చుకుంటున్నారో 5 వాక్యాలలో రాయండి.',
    level: 'A1' as const,
    starter: 'My name is ',
  },
  {
    id: 'wp-journal',
    title: 'Daily Journal: My Day Today',
    teHint: 'ఈరోజు మీరు ఉదయం నుండి చేసిన ముఖ్య పనులు మరియు కొత్తగా నేర్చుకున్న విషయాన్ని రాయండి.',
    level: 'A2' as const,
    starter: 'Today was a ',
  },
  {
    id: 'wp-email',
    title: 'Formal Email: Requesting Leave',
    teHint: 'ఒక రోజు సెలవు కోరుతూ మీ మేనేజర్ లేదా టీచర్‌కు మర్యాదపూర్వకమైన ఇమెయిల్ రాయండి.',
    level: 'B1' as const,
    starter: 'Subject: Leave Request for ',
  },
  {
    id: 'wp-translate',
    title: 'Translate into Natural English',
    teHint: 'తెలుగు వాక్యాన్ని సహజమైన ఇంగ్లీష్‌లోకి అనువదించండి: "నేను ప్రతిరోజూ ఇంగ్లీష్ మాట్లాడటం సాధన చేస్తున్నాను, ఎందుకంటే అది నా కెరీర్‌కు సహాయపడుతుంది."',
    level: 'B1' as const,
    starter: '',
  },
];

