# Sample Conversation Flows

## Scenario 1: Service Request for Washing Machine

```
Bot:  नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है। 
      कृपया बताएं कि आप आज हमसे क्या सहायता चाहते हैं?

Customer: मेरी वॉशिंग मशीन काम नहीं कर रही।

Bot:  धन्यवाद। कृपया अपना पूरा नाम बताएं।

Customer: मैं राजेश शर्मा हूँ।

Bot:  धन्यवाद राजेश। कृपया अपना मोबाइल नंबर बताएं।

Customer: 9876543210

Bot:  और आपका पिनकोड क्या है?

Customer: 110001

Bot:  धन्यवाद। अब कृपया बताएं कि आप किस उत्पाद की सहायता चाहते हैं?

Customer: मैंने पहले ही बता दिया - वॉशिंग मशीन।

Bot:  क्षमा करें, आप इनमें से कौन सा चाहते हैं: 
      वॉशिंग मशीन, माइक्रोवेव, रेफ्रिजरेटर, या डिशवॉशर?

Customer: वॉशिंग मशीन।

Bot:  धन्यवाद। अब कृपया विस्तार से बताएं कि आपकी वॉशिंग मशीन में क्या समस्या है?

Customer: पानी बिल्कुल नहीं भर रहा है।

Bot:  क्षमा करें। कृपया पुष्टि करें - क्या यह जानकारी सही है?
      नाम: राजेश शर्मा
      मोबाइल: 9876543210
      पिनकोड: 110001
      उत्पाद: वॉशिंग मशीन
      समस्या: पानी बिल्कुल नहीं भर रहा है।
      अगर सब सही है तो "हाँ" बोलें।

Customer: हाँ, सब सही है।

Bot:  धन्यवाद। मैं आपके केस को रजिस्टर कर रहा हूँ।
      आपका केस नंबर है: IFB-1704067234-A3F8K2P1
      कृपया इसे नोट कर लें। हमारा टीम 24 घंटों में आपसे संपर्क करेगी।
      धन्यवाद। अलविदा।
```

## Scenario 2: Installation Request (Hinglish)

```
Bot:  नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है।

Customer: Hii, mere paas naya microwave hai, installation chahiye.

Bot:  धन्यवाद। कृपया अपना नाम बताएं।

Customer: Mera naam Priya Singh hai.

Bot:  धन्यवाद प्रिया। आपका मोबाइल नंबर क्या है?

Customer: 9876543211

Bot:  आपका पिनकोड बताएं।

Customer: 400025

Bot:  आप कौन सा उत्पाद install करवाना चाहती हैं?

Customer: Microwave oven.

Bot:  क्षमा करें, आप इनमें से एक चुनें: 
      वॉशिंग मशीन, माइक्रोवेव, रेफ्रिजरेटर, डिशवॉशर, ओवन, या कुकटॉप?

Customer: माइक्रोवेव।

Bot:  धन्यवाद। आपके माइक्रोवेव की कोई विशेष जानकारी?

Customer: Naye aaya hai, abhi install nahi hua.

Bot:  ठीक है। कृपया पुष्टि करें:
      नाम: प्रिया सिंह
      मोबाइल: 9876543211
      पिनकोड: 400025
      उत्पाद: माइक्रोवेव
      समस्या: नया है, अभी install नहीं हुआ।
      सही है न?

Customer: Yes, bilkul sahi hai.

Bot:  बहुत बढ़िया। आपका केस नंबर: IFB-1704067235-K2M9L5Q3
      हमारा टीम जल्द ही आपसे संपर्क करेगी। धन्यवाद!
```

## Scenario 3: General Inquiry

```
Bot:  नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है।

Customer: क्या मेरी रेफ्रिजरेटर की वारंटी बाकी है?

Bot:  धन्यवाद। कृपया अपना नाम बताएं।

Customer: अमर खान।

Bot:  धन्यवाद अमर। आपका 10 अंकों का मोबाइल नंबर बताएं।

Customer: 9876543212

Bot:  आपका पिनकोड क्या है?

Customer: 560001

Bot:  आप किस उत्पाद के बारे में पूछना चाहते हैं?

Customer: रेफ्रिजरेटर।

Bot:  वारंटी की जानकारी के लिए कृपया विस्तार से बताएं।

Customer: मैंने 2021 में एक IFB रेफ्रिजरेटर खरीदा था। क्या वारंटी बाकी है?

Bot:  कृपया पुष्टि करें:
      नाम: अमर खान
      मोबाइल: 9876543212
      पिनकोड: 560001
      उत्पाद: रेफ्रिजरेटर
      पूछताछ: 2021 में खरीदा, वारंटी की जानकारी चाहिए।
      सही है?

Customer: हाँ।

Bot:  धन्यवाद। आपका केस नंबर: IFB-1704067236-P7R1M4S2
      हमारा टीम आपको 24 घंटों में वारंटी की जानकारी देगी। धन्यवाद!
```

## Edge Case Scenarios

### Scenario 4: Multiple Clarifications Needed

```
Customer: Hello, muj problem aah...

Bot:  क्षमा करें, समझ नहीं आया। कृपया अपनी समस्या दोबारा बताएं।

Customer: मेरा...

Bot:  आप अपना नाम बताएं।

Customer: Arun.

Bot:  धन्यवाद अरुण। आपका मोबाइल नंबर क्या है?

Customer: 98765...

[System times out, no response]

Bot:  क्षमा करें, सुना नहीं। कृपया 10 अंकों का मोबाइल नंबर दोबारा बोलें।

Customer: 9876543213

Bot:  धन्यवाद। आपका पिनकोड बताएं।

Customer: [Customer repeats scenario multiple times - retry count increments]
```

### Scenario 5: Invalid Input Handling

```
Customer: मेरा नाम है 12345 और नंबर है...

Bot:  [System ignores numeric input as name]
      क्षमा करें, कृपया अपना सही नाम बताएं।

Customer: ABC 123

Bot:  [Extracts valid alphabetic characters only]
      धन्यवाद। अब मोबाइल नंबर बताएं - 10 अंक।

Customer: 98765 43210  [With spaces]

Bot:  [Strips spaces, validates]
      धन्यवाद। पिनकोड बताएं - 6 अंक।

Customer: 560001560001  [Double entered]

Bot:  [Takes first 6 digits]
      धन्यवाद।
```

## Error Handling Flows

### Network/API Timeout

```
Bot:  कृपया बताएं, आपको क्या समस्या है?

Customer: मेरा डिशवॉशर... [Long pause, system timeout]

Bot:  क्षमा करें, कुछ तकनीकी समस्या हुई है। कृपया बाद में कोशिश करें।

[Session logged with error code]
[Alert sent to ops team]
```

### Case Creation Failure

```
Bot:  धन्यवाद। मैं आपके केस को रजिस्टर कर रहा हूँ।

[Database connection fails]

Bot:  क्षमा करें, कुछ तकनीकी समस्या हुई है। 
      कृपया 30 सेकंड में फिर से कोशिश करें।

[Retry logic triggered]
```

## Hinglish Support Examples

The bot understands and responds to:
- "Mujhe washing machine service chahiye"
- "Mere fridge mein problem hai"
- "Microwave ka installation chahiye"
- "क्या warranty baki hai?"
- "Phone me 9876543210 hai"

All Hinglish inputs are processed through LLM and responded to in pure Hindi.
