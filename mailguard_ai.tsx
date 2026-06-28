import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Mail, 
  Search, 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle, 
  ArrowRight, 
  Upload, 
  RefreshCw, 
  Download, 
  BarChart3, 
  ChevronDown, 
  ChevronUp, 
  Send, 
  Star, 
  FileText, 
  Settings, 
  Sparkles, 
  Check, 
  Info,
  Layers,
  Lock,
  PieChart as PieIcon,
  HelpCircle,
  X,
  Printer
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar, 
  Legend 
} from 'recharts';

// Pre-populated simulation templates
const TEMPLATES = {
  safe: {
    sender: 'billing@netflix.com',
    subject: 'Your monthly invoice is ready to view - March 2026',
    body: `Hello Subscriber,\n\nWe wanted to let you know that your monthly Netflix invoice is now available in your account settings. Your payment of $15.49 was successfully processed using your card ending in 4321.\n\nNo further actions are required from your end. You can download your detailed PDF receipt by logging into your Netflix profile at the official website.\n\nThank you for choosing Netflix!\n\nBest regards,\nThe Netflix Team`
  },
  phishing: {
    sender: 'security-alert-update@paypa1-support-portal-secure-update.com',
    subject: 'URGENT: Your account has been suspended! Verify your details immediately.',
    body: `Dear Valued Customer,\n\nWe detected suspicious login activities on your account from an unrecognized IP address. To safeguard your financial assets, your account access has been temporarily suspended.\n\nTo restore your account and verify your identity, you must log in immediately through our secure portal:\n\n👉 http://bit.ly/paypa1-secure-restore-portal\n\nIf you do not complete the verification process within 24 hours, your funds will be permanently locked and your card details will be reported for risk compliance.\n\nDo not ignore this notification as prompt response is necessary.\n\nSincerely,\nPaypal Security Division & Fraud Prevention`
  }
};

const INITIAL_STATS_DATA = [
  { name: 'Safe', value: 987, color: '#34D399' },
  { name: 'Suspicious', value: 178, color: '#FBBF24' },
  { name: 'Fraud/Phishing', value: 89, color: '#F87171' }
];

const INITIAL_TRENDS_DATA = [
  { week: 'Wk 1', safe: 120, susp: 22, fraud: 10 },
  { week: 'Wk 2', safe: 145, susp: 30, fraud: 15 },
  { week: 'Wk 3', safe: 160, susp: 25, fraud: 12 },
  { week: 'Wk 4', safe: 190, susp: 35, fraud: 18 },
  { week: 'Wk 5', safe: 212, susp: 38, fraud: 20 },
  { week: 'Wk 6', safe: 160, susp: 28, fraud: 14 }
];

const INITIAL_THREATS_DATA = [
  { name: 'Urgent Words', count: 142 },
  { name: 'Spoofed Senders', count: 98 },
  { name: 'Bad Links', count: 112 },
  { name: 'Financial Requests', count: 76 },
  { name: 'Fake Domain', count: 88 }
];

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState('home');
  
  // Form State
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [fileDetails, setFileDetails] = useState(null);
  
  // API settings
  const [apiKey, setApiKey] = useState('');
  const [useGemini, setUseGemini] = useState(false);
  const [showApiSettings, setShowApiSettings] = useState(false);

  // Scanner Loading & Results State
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [isSuccessToast, setIsSuccessToast] = useState(null); // toast controller

  // Dynamic Metrics Bank (increments when users perform real scans!)
  const [totalScans, setTotalScans] = useState(1254);
  const [statsData, setStatsData] = useState(INITIAL_STATS_DATA);
  const [trendsData, setTrendsData] = useState(INITIAL_TRENDS_DATA);
  const [threatsDistribution, setThreatsDistribution] = useState(INITIAL_THREATS_DATA);

  // FAQ state
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Contact State
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Refs for navigation anchoring
  const scannerRef = useRef(null);
  const featuresRef = useRef(null);
  const dashboardRef = useRef(null);
  const howItWorksRef = useRef(null);
  const contactRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setIsSuccessToast({ message, type });
    setTimeout(() => {
      setIsSuccessToast(null);
    }, 4000);
  };

  const scrollToSection = (elementRef, tabName) => {
    setActiveTab(tabName);
    if (elementRef && elementRef.current) {
      elementRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const loadTemplate = (type) => {
    const template = TEMPLATES[type];
    setSender(template.sender);
    setSubject(template.subject);
    setBody(template.body);
    setFileDetails(null);
    showToast(`Loaded pre-populated ${type === 'safe' ? 'Safe' : 'Fake Phishing'} email! Scroll down to Scan!`, 'info');
  };

  const handleEmlUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileDetails({ name: file.name, size: (file.size / 1024).toFixed(1) + ' KB' });
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target.result;
        
        // Basic naive regex parsing for common EML headers
        const fromMatch = text.match(/^From:\s*(.*)$/im);
        const subjectMatch = text.match(/^Subject:\s*(.*)$/im);
        
        // Find header boundary and isolate body content
        const headerEndIndex = text.search(/\r?\n\r?\n/);
        let rawBody = '';
        if (headerEndIndex !== -1) {
          rawBody = text.slice(headerEndIndex + 4);
        } else {
          rawBody = text;
        }

        // Clean up crude HTML tags if present in simple text bodies
        const cleanBody = rawBody
          .replace(/<[^>]*>/g, '') // remove HTML tags
          .replace(/&nbsp;/g, ' ')
          .slice(0, 1500); // pull first chunk for scanner analysis

        setSender(fromMatch ? fromMatch[1].replace(/[<>]/g, '').trim() : 'uploaded-sender@security-test.com');
        setSubject(subjectMatch ? subjectMatch[1].trim() : 'Scanned EML Message');
        setBody(cleanBody.trim() || 'No explicit plain text body could be automatically pulled. Please check details below.');
        
        showToast('Successfully parsed external .eml file headers & content!', 'success');
      };
      reader.readAsText(file);
    }
  };

  const runLocalAnalysis = (senderStr, subjectStr, bodyStr) => {
    let score = 0;
    const threats = [];
    const textToAnalyze = `${subjectStr} ${bodyStr}`.toLowerCase();
    const senderLower = senderStr.toLowerCase();

    // Check for high risk urgent triggers
    const urgentTriggers = [
      'urgent', 'immediately', 'suspended', '24 hours', 'action required', 
      'expires soon', 'security alert', 'unauthorized', 'unusual activity', 
      'restricted', 'verify your account', 'locked', 'compromised'
    ];
    let urgentMatches = 0;
    urgentTriggers.forEach(word => {
      if (textToAnalyze.includes(word)) urgentMatches++;
    });

    if (urgentMatches > 0) {
      score += Math.min(urgentMatches * 15, 35);
      threats.push({
        name: 'Urgent & Coercive Phrasing',
        desc: `Identified ${urgentMatches} high-pressure statements urging rapid actions to bypass safety scrutiny.`
      });
    }

    // Check for financial credentials queries
    const financialTriggers = [
      'password', 'otp', 'one-time password', 'credit card', 'bank details', 
      'social security', 'payment verification', 'invoice payment', 'routing number',
      'personal details', 'pin code', 'login details'
    ];
    let financialMatches = 0;
    financialTriggers.forEach(word => {
      if (textToAnalyze.includes(word)) financialMatches++;
    });

    if (financialMatches > 0) {
      score += Math.min(financialMatches * 20, 40);
      threats.push({
        name: 'Sensitive Credential Request',
        desc: `High probability target pattern detected asking for passwords, payment cards, or sensitive OTP profiles.`
      });
    }

    // Check for generic email provider risk (spoofed domain lookalikes)
    const knownBrands = ['paypal', 'netflix', 'google', 'microsoft', 'amazon', 'apple', 'chase', 'bankofamerica', 'fedex', 'ups', 'dhl'];
    let brandClaimed = null;
    let isSpoofedDomain = false;

    knownBrands.forEach(brand => {
      if (textToAnalyze.includes(brand) || senderLower.includes(brand)) {
        brandClaimed = brand;
        // If they use a free domain but claim standard company name, or if the domain is slightly off
        const matchesOfficialDomain = senderLower.endsWith(`@${brand}.com`) || senderLower.endsWith(`.support.${brand}.com`) || senderLower.endsWith(`@mail.${brand}.com`);
        if (!matchesOfficialDomain && senderLower !== '') {
          isSpoofedDomain = true;
        }
      }
    });

    if (isSpoofedDomain) {
      score += 35;
      threats.push({
        name: 'Spoofed Brand Identity',
        desc: `The message refers to official business of "${brandClaimed?.toUpperCase()}" but operates off an unverified domain: "${senderStr}".`
      });
    }

    const freeMailProviders = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'aol.com', 'zoho.com', 'proton.me'];
    const sentFromFreeMail = freeMailProviders.some(prov => senderLower.endsWith(`@${prov}`));
    if (sentFromFreeMail && brandClaimed) {
      score += 25;
      threats.push({
        name: 'Mismatched Mail Provider Origin',
        desc: 'Official support notifications never originate from a generic free email provider address.'
      });
    }

    // Check links & shortened redirects
    const urlPattern = /(https?:\/\/[^\s]+)/g;
    const urls = textToAnalyze.match(urlPattern) || [];
    let containsRedirectShortener = false;

    const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'rebrand.ly'];
    urls.forEach(url => {
      if (shorteners.some(sh => url.includes(sh))) {
        containsRedirectShortener = true;
      }
    });

    if (containsRedirectShortener) {
      score += 30;
      threats.push({
        name: 'Masked Redirect Link (Shortener)',
        desc: 'Includes shortened urls (such as bit.ly) frequently deployed by scammers to mask real target servers.'
      });
    } else if (urls.length > 0 && score > 15) {
      score += 15;
      threats.push({
        name: 'Suspicious Hyperlinks Present',
        desc: 'Contains multiple embedded redirects coupled with high-threat keyword triggers.'
      });
    }

    // Grammar flaws check
    const grammarAlerts = ['kindly verify', 'dear client', 'secured portal link', 'click down below', 'your cash is block'];
    let grammarMatches = 0;
    grammarAlerts.forEach(phrase => {
      if (textToAnalyze.includes(phrase)) grammarMatches++;
    });
    if (grammarMatches > 0) {
      score += 15;
      threats.push({
        name: 'Grammatical Red Flags',
        desc: 'Contains awkward greetings or grammatical constructions common to overseas malicious operators.'
      });
    }

    // Normalize final outputs
    score = Math.min(score, 100);
    if (score === 0 && (senderStr || bodyStr)) {
      score = 8; // base minimum safety variance
    }

    let status = 'Safe';
    let colorClass = 'text-green-500';
    let badgeBg = 'bg-green-100 border-green-300';
    
    if (score >= 80) {
      status = 'High Risk';
      colorClass = 'text-red-500';
      badgeBg = 'bg-red-100 border-red-300';
    } else if (score >= 40) {
      status = 'Suspicious';
      colorClass = 'text-amber-500';
      badgeBg = 'bg-amber-100 border-amber-300';
    }

    let recommendation = "This email passed our structural assessment checklist. However, if this message requires external actions you did not request, inspect details independently.";
    if (status === 'Suspicious') {
      recommendation = "Attention: This email presents risk characteristics. We recommend manually validating the sender address. Do not log into credentials or provide phone data before confirming authority.";
    } else if (status === 'High Risk') {
      recommendation = "WARNING: Critical threat markers identified! This appears to be an active phishing vector. Do NOT interact with URLs, download attached files, or reply. Mark as Spam immediately.";
    }

    return {
      score,
      status,
      threats,
      recommendation,
      isLocal: true,
      scannedAt: new Date().toLocaleTimeString()
    };
  };

  const handleAiScan = async () => {
    if (!sender && !body) {
      showToast('Please insert a sender email address or email body first.', 'error');
      return;
    }

    setIsScanning(true);
    setScanResult(null);

    // Simulate 1.5s scanning visualizer
    await new Promise((resolve) => setTimeout(resolve, 1600));

    // If Gemini Toggle is active and key is supplied, query the Gemini API Live Endpoint
    if (useGemini && apiKey) {
      try {
        const prompt = `Analyze this email for security fraud and phishing risk:
        Sender: "${sender}"
        Subject: "${subject}"
        Body Content: "${body}"

        Examine domains, urgent language, hyperlinks, and mismatch indicators. Provide structured JSON analytical output exactly conforming to this schema:
        {
          "score": <number from 0 to 100>,
          "status": "Safe" | "Suspicious" | "High Risk",
          "threats": [
             { "name": "Threat Header", "desc": "Context details explanation" }
          ],
          "recommendation": "Security guidance instructions"
        }
        Do not add other markdown wrappers or texts besides pure JSON.`;

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          })
        });

        if (!response.ok) {
          throw new Error(`API returned standard error code: ${response.status}`);
        }

        const data = await response.json();
        const responseText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (responseText) {
          const parsedResult = JSON.parse(responseText);
          setScanResult({
            score: parsedResult.score ?? 50,
            status: parsedResult.status ?? 'Suspicious',
            threats: parsedResult.threats ?? [],
            recommendation: parsedResult.recommendation ?? "Carefully evaluate details.",
            isLocal: false,
            scannedAt: new Date().toLocaleTimeString()
          });

          // Dynamic update of dashboard counters on scanner successes
          updateGlobalAnalytics(parsedResult.status, parsedResult.score);
          showToast('Live Gemini AI assessment successful!', 'success');
        } else {
          throw new Error('Could not parse Gemini JSON body block.');
        }

      } catch (err) {
        console.error("Gemini Scan Error:", err);
        // Graceful fallback to rule-based engine upon API errors
        const localRes = runLocalAnalysis(sender, subject, body);
        setScanResult(localRes);
        updateGlobalAnalytics(localRes.status, localRes.score);
        showToast('Gemini API Error. Auto-recovered using Local Rule Engine!', 'info');
      } finally {
        setIsScanning(false);
      }
    } else {
      // Direct Local Rule-Based Engine
      const localRes = runLocalAnalysis(sender, subject, body);
      setScanResult(localRes);
      updateGlobalAnalytics(localRes.status, localRes.score);
      showToast('Scan complete. Safety report compiled locally.', 'success');
      setIsScanning(false);
    }
  };

  const updateGlobalAnalytics = (status, score) => {
    setTotalScans(prev => prev + 1);
    
    // Update the pie chart category counters
    setStatsData(prevData => {
      return prevData.map(item => {
        if (status === 'Safe' && item.name === 'Safe') {
          return { ...item, value: item.value + 1 };
        } else if (status === 'Suspicious' && item.name === 'Suspicious') {
          return { ...item, value: item.value + 1 };
        } else if (status === 'High Risk' && item.name === 'Fraud/Phishing') {
          return { ...item, value: item.value + 1 };
        }
        return item;
      });
    });

    // Increment trends data for active week (Wk 6)
    setTrendsData(prevTrends => {
      return prevTrends.map(item => {
        if (item.week === 'Wk 6') {
          return {
            ...item,
            safe: status === 'Safe' ? item.safe + 1 : item.safe,
            susp: status === 'Suspicious' ? item.susp + 1 : item.susp,
            fraud: status === 'High Risk' ? item.fraud + 1 : item.fraud
          };
        }
        return item;
      });
    });

    // Update Threat Distribution
    if (score > 30) {
      setThreatsDistribution(prevThreats => {
        return prevThreats.map((item, index) => {
          // Increment random threat item to simulate natural telemetry
          if (index === Math.floor(Math.random() * prevThreats.length)) {
            return { ...item, count: item.count + 1 };
          }
          return item;
        });
      });
    }
  };

  const resetScanner = () => {
    setSender('');
    setSubject('');
    setBody('');
    setFileDetails(null);
    setScanResult(null);
    showToast('Scanner fields cleared successfully.', 'info');
  };

  const triggerPrintReport = () => {
    if (!scanResult) return;
    
    const printWindow = window.open('', '_blank');
    const content = `
      <html>
        <head>
          <title>MailGuard AI Security Audit - Report</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #2D3748; line-height: 1.6; }
            .header { border-bottom: 2px solid #6B46C1; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
            .brand { color: #6B46C1; font-size: 28px; font-weight: bold; }
            .badge { padding: 8px 16px; border-radius: 20px; font-weight: bold; text-transform: uppercase; display: inline-block; }
            .badge-safe { background: #DEF7EC; color: #03543F; }
            .badge-susp { background: #FEF3C7; color: #92400E; }
            .badge-risk { background: #FDE8E8; color: #9B1C1C; }
            .panel { background: #F9FAFB; padding: 20px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #E5E7EB; }
            .section-title { font-size: 18px; color: #4A5568; margin-bottom: 12px; font-weight: 600; border-left: 4px solid #C8A2FF; padding-left: 10px; }
            .score-circle { font-size: 36px; font-weight: bold; color: #6B46C1; }
            .threat-item { margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px dashed #E5E7EB; }
            .threat-title { font-weight: bold; color: #1A202C; }
            .footer { margin-top: 50px; font-size: 12px; text-align: center; color: #A0AEC0; border-top: 1px solid #E5E7EB; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <span class="brand">🛡️ MailGuard AI</span>
              <div>Fraud Detection System Report</div>
            </div>
            <div>
              <span class="badge ${scanResult.status === 'Safe' ? 'badge-safe' : scanResult.status === 'Suspicious' ? 'badge-susp' : 'badge-risk'}">
                ${scanResult.status}
              </span>
            </div>
          </div>
          
          <div style="display: flex; gap: 20px; margin-bottom: 30px;">
            <div class="panel" style="flex: 1; margin-bottom: 0;">
              <div class="section-title">Audit Meta</div>
              <p><strong>Sender:</strong> ${sender || 'N/A'}</p>
              <p><strong>Subject:</strong> ${subject || 'N/A'}</p>
              <p><strong>Date Audited:</strong> ${new Date().toLocaleDateString()} @ ${scanResult.scannedAt}</p>
              <p><strong>Analysis Core:</strong> ${scanResult.isLocal ? 'Rule-Based Engine V2.6' : 'Gemini LLM Real-time Integration'}</p>
            </div>
            
            <div class="panel" style="flex: 1; margin-bottom: 0; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center;">
              <div class="section-title">Cyber Security Risk Score</div>
              <div class="score-circle">${scanResult.score}%</div>
              <p style="margin: 5px 0 0 0;">${scanResult.score >= 80 ? 'CRITICAL ACTION REQUIRED' : scanResult.score >= 40 ? 'SUSPICIOUS INDICATORS' : 'TRUSTWORTHY OR NO PHISH THREATS'}</p>
            </div>
          </div>

          <div class="panel">
            <div class="section-title">AI Deep Recommendation</div>
            <p style="font-size: 16px; font-style: italic; color: #2D3748;">"${scanResult.recommendation}"</p>
          </div>

          <div class="panel">
            <div class="section-title">Identified Indicators of Compromise (${scanResult.threats.length})</div>
            ${scanResult.threats.length === 0 ? '<p>No structural, linguistic, or domain-spoof threat vectors flagged.</p>' : 
              scanResult.threats.map(thr => `
                <div class="threat-item">
                  <div class="threat-title">⚠️ ${thr.name}</div>
                  <div>${thr.desc}</div>
                </div>
              `).join('')
            }
          </div>

          <div class="panel">
            <div class="section-title">Original Scanned Material</div>
            <div style="font-family: monospace; white-space: pre-wrap; font-size: 13px; color: #4A5568; background: #FFF; padding: 15px; border-radius: 4px; border: 1px solid #E5E7EB; max-height: 250px; overflow-y: auto;">
              ${body || '(No Email body text provided for archive record)'}
            </div>
          </div>

          <div class="footer">
            <p>Copyright © 2026 MailGuard AI - Cloud security suite for fraud detection and phishing containment.</p>
            <p>This automated assessment report should not serve as an absolute liability guarantee. Check suspicious emails carefully.</p>
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(content);
    printWindow.document.close();
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      showToast('Please fill in all contact details.', 'error');
      return;
    }
    setContactSubmitted(true);
    showToast('Thank you! Our cybersecurity response squad will reply in 24 hours.', 'success');
  };

  return (
    <div className="min-h-screen bg-[#FDFBFF] text-slate-800 font-sans selection:bg-[#E8D9FF] overflow-x-hidden relative">
      
      {/* Background soft lavender gradients & grids */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#E8D9FF]/40 via-transparent to-[#FDFBFF] pointer-events-none z-0" />
      <div className="absolute top-[800px] left-0 w-96 h-96 bg-[#C8A2FF]/10 blur-3xl rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-[200px] right-0 w-[40rem] h-[40rem] bg-[#E8D9FF]/30 blur-3xl rounded-full pointer-events-none z-0" />
      
      {/* Custom Global CSS Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        .glass-card {
          background: rgba(255, 255, 255, 0.75);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(200, 162, 255, 0.3);
          box-shadow: 0 10px 30px -10px rgba(107, 70, 193, 0.08);
        }
        .glowing-shield {
          animation: pulseGlow 3s infinite ease-in-out;
        }
        @keyframes pulseGlow {
          0%, 100% { filter: drop-shadow(0 0 15px rgba(200, 162, 255, 0.4)); transform: translateY(0); }
          50% { filter: drop-shadow(0 0 30px rgba(107, 70, 193, 0.6)); transform: translateY(-8px); }
        }
        .animate-dash-ring {
          stroke-dasharray: 283;
          stroke-dashoffset: 283;
          animation: fillProgress 1.4s ease-out forwards;
        }
        @keyframes fillProgress {
          to { stroke-dashoffset: var(--dash-offset); }
        }
      `}} />

      {}
      {isSuccessToast && (
        <div className="fixed top-24 right-6 z-50 animate-bounce transition-all duration-300">
          <div className={`flex items-center gap-3 p-4 rounded-xl shadow-xl border ${
            isSuccessToast.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
            isSuccessToast.type === 'info' ? 'bg-indigo-50 border-indigo-200 text-indigo-800' :
            'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}>
            <Shield className="w-5 h-5 flex-shrink-0 text-current animate-pulse" />
            <p className="text-sm font-medium">{isSuccessToast.message}</p>
            <button onClick={() => setIsSuccessToast(null)} className="p-1 hover:bg-black/5 rounded">
              <X className="w-4 h-4 text-current" />
            </button>
          </div>
        </div>
      )}

      {}
      <nav className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-[#C8A2FF]/20 py-4 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => scrollToSection(scannerRef, 'home')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#6B46C1] to-[#C8A2FF] flex items-center justify-center text-white shadow-lg shadow-[#6B46C1]/20">
              <Shield className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-[#6B46C1] to-[#C8A2FF] bg-clip-text text-transparent">
                MailGuard AI
              </span>
              <span className="block text-[9px] text-[#6B46C1] tracking-widest font-semibold uppercase">Cloud Security</span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            <button 
              onClick={() => scrollToSection(scannerRef, 'home')}
              className={`text-sm font-medium transition-colors ${activeTab === 'home' ? 'text-[#6B46C1] font-semibold' : 'text-slate-600 hover:text-[#6B46C1]'}`}
            >
              Scanner
            </button>
            <button 
              onClick={() => scrollToSection(featuresRef, 'features')}
              className={`text-sm font-medium transition-colors ${activeTab === 'features' ? 'text-[#6B46C1] font-semibold' : 'text-slate-600 hover:text-[#6B46C1]'}`}
            >
              Features
            </button>
            <button 
              onClick={() => scrollToSection(dashboardRef, 'dashboard')}
              className={`text-sm font-medium transition-colors ${activeTab === 'dashboard' ? 'text-[#6B46C1] font-semibold' : 'text-slate-600 hover:text-[#6B46C1]'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => scrollToSection(howItWorksRef, 'about')}
              className={`text-sm font-medium transition-colors ${activeTab === 'about' ? 'text-[#6B46C1] font-semibold' : 'text-slate-600 hover:text-[#6B46C1]'}`}
            >
              How It Works
            </button>
            <button 
              onClick={() => scrollToSection(contactRef, 'contact')}
              className={`text-sm font-medium transition-colors ${activeTab === 'contact' ? 'text-[#6B46C1] font-semibold' : 'text-slate-600 hover:text-[#6B46C1]'}`}
            >
              Contact Support
            </button>
          </div>

          {/* Actions & Live Toggle Trigger */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowApiSettings(true)}
              className="p-2.5 rounded-xl border border-[#C8A2FF]/30 hover:bg-[#E8D9FF]/20 text-slate-700 transition-all duration-200 relative group"
              title="Configure Gemini LLM Scanner"
            >
              <Settings className="w-5 h-5 text-[#6B46C1] group-hover:rotate-45 transition-transform" />
              {useGemini && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border border-white animate-pulse" />
              )}
            </button>
            <button 
              onClick={() => scrollToSection(scannerRef, 'scanner')}
              className="bg-gradient-to-r from-[#6B46C1] to-[#805AD5] hover:from-[#553C9A] hover:to-[#6B46C1] text-white text-sm font-medium px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Scan Now
            </button>
          </div>
        </div>
      </nav>

      {}
      {showApiSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 border border-[#C8A2FF]/40 shadow-2xl relative animate-in zoom-in duration-200">
            <button 
              onClick={() => setShowApiSettings(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
              <h3 className="text-xl font-bold text-slate-900">Gemini Live Connection</h3>
            </div>

            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              Activate real-time generative AI context deep scanning! By default, MailGuard uses internal heuristic evaluation rules. Provide your own <strong>Gemini API Key</strong> to activate deep contextual LLM scanning.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Use Gemini Integration Mode
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (!apiKey) {
                        showToast("Please supply your API Key before turning Live mode ON.", "error");
                        return;
                      }
                      setUseGemini(true);
                      showToast("Gemini deep engine activated!", "success");
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${
                      useGemini 
                        ? 'bg-purple-50 border-purple-300 text-purple-700 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🚀 Live Gemini Scan (Active)
                  </button>
                  <button
                    onClick={() => {
                      setUseGemini(false);
                      showToast("Returned to high-speed local engine.", "info");
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${
                      !useGemini 
                        ? 'bg-purple-50 border-purple-300 text-purple-700 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ⚡ Heuristics (Local Rules)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Your API Key
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      if (e.target.value) {
                        setUseGemini(true);
                      } else {
                        setUseGemini(false);
                      }
                    }}
                    placeholder="AIzaSy..."
                    className="w-full text-sm py-2.5 pl-3 pr-10 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6B46C1]"
                  />
                  <div className="absolute right-3 top-3">
                    <Lock className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  No key? Leaving this blank runs the local model automatically!
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowApiSettings(false)}
              className="w-full bg-[#6B46C1] hover:bg-[#553C9A] text-white py-2.5 rounded-xl font-medium transition"
            >
              Save & Apply Settings
            </button>
          </div>
        </div>
      )}

      {}
      <header className="relative pt-12 pb-24 md:py-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-12 gap-12 items-center">
            
            {/* Left messaging column */}
            <div className="md:col-span-7 space-y-6 text-center md:text-left z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8D9FF] text-[#6B46C1] border border-[#C8A2FF]/40 text-xs font-bold uppercase tracking-wider animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                Next-Gen Threat Telemetry
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Detect Fake Emails <br />
                <span className="bg-gradient-to-r from-[#6B46C1] via-[#805AD5] to-[#C8A2FF] bg-clip-text text-transparent">
                  Instantly with AI
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Protect yourself from advanced social engineering, credentials harvesting, spear phishing, brand spoofing, and spoofed headers using automated AI inspection.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start pt-2">
                <button
                  onClick={() => scrollToSection(scannerRef, 'home')}
                  className="bg-gradient-to-r from-[#6B46C1] to-[#805AD5] hover:opacity-95 text-white font-semibold px-8 py-4 rounded-2xl shadow-xl shadow-[#6B46C1]/20 flex items-center justify-center gap-2 transform hover:-translate-y-1 transition duration-200"
                >
                  <Search className="w-5 h-5" />
                  Scan New Email
                </button>
                <button
                  onClick={() => scrollToSection(featuresRef, 'features')}
                  className="bg-white hover:bg-slate-50 text-slate-700 font-semibold px-8 py-4 rounded-2xl shadow-md border border-slate-100 flex items-center justify-center gap-2 transform hover:-translate-y-1 transition duration-200"
                >
                  Explore Security Indicators
                  <ArrowRight className="w-4 h-4 text-[#6B46C1]" />
                </button>
              </div>

              {/* Dynamic stats preview bar */}
              <div className="grid grid-cols-3 gap-4 pt-8 border-t border-[#C8A2FF]/20 max-w-lg mx-auto md:mx-0">
                <div>
                  <div className="text-2xl font-black text-slate-800">1.2M+</div>
                  <div className="text-xs text-slate-500 font-medium">Global Scans</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-[#6B46C1]">98.9%</div>
                  <div className="text-xs text-slate-500 font-medium">Accuracy index</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-emerald-500">{"< 2s"}</div>
                  <div className="text-xs text-slate-500 font-medium">Scan Time</div>
                </div>
              </div>
            </div>

            {/* Right graphic column */}
            <div className="md:col-span-5 flex justify-center items-center relative">
              <div className="absolute w-80 h-80 bg-[#C8A2FF]/20 rounded-full blur-3xl -z-10" />
              
              {/* Animated Interactive Security Shield Container */}
              <div className="relative w-full max-w-[340px] aspect-square bg-gradient-to-tr from-white to-[#FDFBFF] rounded-3xl border border-[#C8A2FF]/40 shadow-2xl p-6 flex flex-col justify-between items-center glowing-shield glass-card">
                <div className="w-full flex justify-between items-center border-b border-[#E8D9FF] pb-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
                  </div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Active Guard</span>
                </div>

                <div className="my-6 relative flex items-center justify-center">
                  <div className="absolute w-24 h-24 rounded-full bg-purple-100 animate-ping opacity-40" />
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#6B46C1] to-[#C8A2FF] flex items-center justify-center text-white shadow-xl shadow-[#6B46C1]/20 relative z-10">
                    <Shield className="w-10 h-10 animate-spin-slow" />
                  </div>
                </div>

                <div className="w-full text-center space-y-1">
                  <p className="text-xs text-slate-400 font-medium">Real-time Telemetry</p>
                  <p className="text-sm font-bold text-slate-700">Heuristics Engine Active</p>
                  <p className="text-[11px] text-indigo-600 bg-indigo-50 inline-block px-2.5 py-0.5 rounded-full font-semibold">
                    {useGemini ? "⚡ Gemini Live Connected" : "✓ Local Analysis Enabled"}
                  </p>
                </div>
              </div>

              {/* Decorative floating components */}
              <div className="absolute -top-6 -right-6 glass-card px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-lg animate-bounce duration-1000">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-700">SPF Verified</span>
              </div>

              <div className="absolute -bottom-6 -left-6 glass-card px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-lg">
                <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-700">Spoof Alert</span>
              </div>
            </div>

          </div>
        </div>
      </header>

      {}
      <section className="bg-gradient-to-b from-transparent to-[#F3EBFF]/20 py-8 border-t border-[#C8A2FF]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B46C1]/75">
            Want a quick interactive run? Click below to load demo emails
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => loadTemplate('safe')}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold px-5 py-3 rounded-xl border border-emerald-200 transition flex items-center gap-2 shadow-sm"
            >
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              Load Legit Netflix Invoice
            </button>
            <button
              onClick={() => loadTemplate('phishing')}
              className="bg-rose-50 hover:bg-rose-100 text-rose-800 text-sm font-semibold px-5 py-3 rounded-xl border border-rose-200 transition flex items-center gap-2 shadow-sm"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
              Load Fake Urgent PayPal Suspense
            </button>
          </div>
        </div>
      </section>

      {}
      <section ref={scannerRef} className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-10">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">AI Email Threat Scanner</h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Inspect suspicious senders, verify dangerous redirect anchors, and audit risk profile parameters easily.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
            
            {/* Top scanning animation cover (appears when analyzing) */}
            {isScanning && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-30 flex flex-col items-center justify-center space-y-6">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-4 border-slate-100 border-t-[#6B46C1] animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-[#6B46C1] animate-pulse" />
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <p className="text-lg font-black text-slate-800 animate-pulse">Analyzing Email Metadata...</p>
                  <p className="text-xs text-[#6B46C1] font-semibold tracking-wide">
                    {useGemini ? "Contacting Live Gemini Decryption..." : "Applying Local Heuristic Safety Checklists..."}
                  </p>
                </div>
              </div>
            )}

            {/* Inputs Grid */}
            <div className="space-y-6">
              
              {/* Header block with upload options */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C8A2FF]/20 pb-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#6B46C1]" />
                  Threat Scan Workspace
                </span>
                
                {/* File EML uploader trigger button */}
                <div className="relative">
                  <input 
                    type="file" 
                    accept=".eml" 
                    onChange={handleEmlUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <button className="bg-[#E8D9FF] hover:bg-[#DBC3FF] text-[#6B46C1] text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-2 border border-[#C8A2FF]/30">
                    <Upload className="w-3.5 h-3.5" />
                    {fileDetails ? `EML Uploaded: ${fileDetails.size}` : "Upload .EML File"}
                  </button>
                </div>
              </div>

              {/* Sender address field */}
              <div className="grid sm:grid-cols-12 gap-4 items-center">
                <label className="sm:col-span-3 text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Sender Email
                </label>
                <div className="sm:col-span-9">
                  <input
                    type="email"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="support@paypal.com or scammer@paypa1-security-alert.com"
                    className="w-full text-sm px-4 py-3 rounded-xl border border-[#C8A2FF]/30 focus:outline-none focus:ring-2 focus:ring-[#6B46C1] bg-white/50"
                  />
                </div>
              </div>

              {/* Subject field */}
              <div className="grid sm:grid-cols-12 gap-4 items-center">
                <label className="sm:col-span-3 text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Email Subject
                </label>
                <div className="sm:col-span-9">
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Account Security Suspend Update Notice"
                    className="w-full text-sm px-4 py-3 rounded-xl border border-[#C8A2FF]/30 focus:outline-none focus:ring-2 focus:ring-[#6B46C1] bg-white/50"
                  />
                </div>
              </div>

              {/* Body Content input */}
              <div className="grid sm:grid-cols-12 gap-4 items-start">
                <label className="sm:col-span-3 text-xs font-bold text-slate-600 uppercase tracking-wider pt-2.5">
                  Email Body Content
                </label>
                <div className="sm:col-span-9">
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={6}
                    placeholder="Paste full text contents of the suspect email, including raw redirect urls and urgent instructions..."
                    className="w-full text-sm px-4 py-3 rounded-xl border border-[#C8A2FF]/30 focus:outline-none focus:ring-2 focus:ring-[#6B46C1] bg-white/50 resize-y"
                  />
                </div>
              </div>

              {/* Operational Trigger Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#C8A2FF]/10">
                <button
                  onClick={resetScanner}
                  type="button"
                  className="px-5 py-3 rounded-xl text-slate-500 hover:bg-slate-100 text-sm font-semibold transition"
                >
                  Reset Form
                </button>
                <button
                  onClick={handleAiScan}
                  type="button"
                  className="bg-[#6B46C1] hover:bg-[#553C9A] text-white px-8 py-3.5 rounded-xl font-bold text-sm shadow-lg shadow-[#6B46C1]/20 transition flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Analyze Security Indicators
                </button>
              </div>

            </div>
          </div>

          {}
          {scanResult && (
            <div className="mt-8 bg-white border border-[#C8A2FF]/40 shadow-2xl rounded-3xl p-6 sm:p-8 animate-in slide-in-from-bottom duration-300">
              
              {/* Main title metadata */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8D9FF] pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Assessment Report</span>
                    <span className="text-[10px] bg-slate-100 font-semibold px-2.5 py-0.5 rounded text-slate-500">
                      {scanResult.isLocal ? "Local Engine" : "Gemini AI Core"}
                    </span>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">Audit Risk Breakdown</h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={triggerPrintReport}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print PDF Report
                  </button>
                </div>
              </div>

              {/* Grid content layout */}
              <div className="grid md:grid-cols-12 gap-8 pt-6 items-center">
                
                {/* Score percentage circular indicator (Recharts simulation/HTML styled widget) */}
                <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Fraud Hazard Score</span>
                  
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    
                    {/* SVG circular track */}
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="52"
                        className="stroke-slate-200"
                        strokeWidth="10"
                        fill="transparent"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="52"
                        className={`${
                          scanResult.score >= 80 ? 'stroke-rose-500' :
                          scanResult.score >= 40 ? 'stroke-amber-400' :
                          'stroke-emerald-400'
                        } transition-all duration-1000`}
                        strokeWidth="10"
                        fill="transparent"
                        strokeDasharray={326}
                        strokeDashoffset={326 - (326 * scanResult.score) / 100}
                        strokeLinecap="round"
                      />
                    </svg>

                    {/* Absolute center score value */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-black text-slate-800">{scanResult.score}%</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Hazard</span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide ${
                      scanResult.status === 'High Risk' ? 'bg-red-50 text-red-600 border border-red-200' :
                      scanResult.status === 'Suspicious' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-green-50 text-green-700 border border-green-200'
                    }`}>
                      {scanResult.status}
                    </span>
                  </div>
                </div>

                {/* Heuristic detail assessment list */}
                <div className="md:col-span-8 space-y-4">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Target Threat Profile Recommendations
                    </span>
                    <p className="text-sm font-semibold text-slate-700 leading-relaxed bg-[#F3EBFF]/30 border border-[#C8A2FF]/20 p-4 rounded-xl">
                      💡 {scanResult.recommendation}
                    </p>
                  </div>

                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Identified Risk Indicators ({scanResult.threats.length})
                    </span>

                    {scanResult.threats.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        Zero suspicious indicators or social engineering patterns flagged.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-2">
                        {scanResult.threats.map((thr, idx) => (
                          <div key={idx} className="p-3 bg-red-50/50 hover:bg-red-50 border border-red-100/80 rounded-xl space-y-0.5 text-xs">
                            <div className="font-extrabold text-red-800 flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                              {thr.name}
                            </div>
                            <p className="text-slate-600 leading-relaxed font-medium">{thr.desc}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      </section>

      {}
      <section ref={dashboardRef} className="py-20 bg-slate-50/70 border-y border-[#C8A2FF]/10 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-16">
            <div className="inline-flex items-center gap-1.5 bg-purple-100/60 text-[#6B46C1] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <BarChart3 className="w-3.5 h-3.5" />
              Realtime Global Telemetry
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">MailGuard AI Threat Intelligence</h2>
            <p className="text-sm text-slate-600 max-w-2xl mx-auto">
              Inspect active global mail scanner logs and metrics. Performing scans automatically increments the database records and charts on-the-fly!
            </p>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Scanned</p>
              <p className="text-3xl font-black text-slate-900">{totalScans}</p>
              <span className="text-[10px] text-emerald-500 font-bold">✓ Live increment active</span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Safe Emails</p>
              <p className="text-3xl font-black text-emerald-500">{statsData.find(item => item.name === 'Safe')?.value ?? 987}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Clean / Authorized</span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Suspicious</p>
              <p className="text-3xl font-black text-amber-500">{statsData.find(item => item.name === 'Suspicious')?.value ?? 178}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Low confidence logs</span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fraud Blocked</p>
              <p className="text-3xl font-black text-red-500">{statsData.find(item => item.name === 'Fraud/Phishing')?.value ?? 89}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Phishing & Ransom</span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#C8A2FF]/30 bg-purple-50/50 shadow-sm space-y-1 col-span-2 md:col-span-1">
              <p className="text-xs font-bold text-[#6B46C1] uppercase tracking-wider">Accuracy Index</p>
              <p className="text-3xl font-black text-[#6B46C1]">98.9%</p>
              <span className="text-[10px] text-slate-500 font-semibold">Vetted algorithms</span>
            </div>
          </div>

          {/* Recharts Graphical Visuals Block */}
          <div className="grid md:grid-cols-12 gap-8">
            
            {/* Pie Chart category proportion */}
            <div className="md:col-span-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <PieIcon className="w-4 h-4 text-[#6B46C1]" />
                  Threat Ratio Distribution
                </h3>
                <p className="text-xs text-slate-500 mb-4">Proportion representation of scanned metrics database.</p>
              </div>

              <div className="w-full h-56 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statsData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {statsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip cursor={{ fill: 'transparent' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 text-center">
                {statsData.map((item, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">{item.name}</span>
                    <span className="text-sm font-extrabold text-slate-700">{item.value} Scans</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly trends Area Chart */}
            <div className="md:col-span-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="mb-6">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Security Scanning Activity Vectors
                </h3>
                <p className="text-xs text-slate-500">Breakdown of weekly safety scans and threat telemetry records.</p>
              </div>

              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendsData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSafe" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#34D399" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#34D399" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorSusp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#FBBF24" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F87171" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#F87171" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="week" stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <Tooltip />
                    <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="safe" name="Safe Logs" stroke="#34D399" strokeWidth={2} fillOpacity={1} fill="url(#colorSafe)" />
                    <Area type="monotone" dataKey="susp" name="Suspicious" stroke="#FBBF24" strokeWidth={2} fillOpacity={1} fill="url(#colorSusp)" />
                    <Area type="monotone" dataKey="fraud" name="Fraud Blocked" stroke="#F87171" strokeWidth={2} fillOpacity={1} fill="url(#colorFraud)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Third Threat Types Horizontal Bar Chart */}
          <div className="mt-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-1">
                Frequently Identified Cyber Indicators Breakdown
              </h3>
              <p className="text-xs text-slate-500">Distribution volume across different fraudulent social engineering signals detected.</p>
            </div>

            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={threatsDistribution} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip cursor={{ fill: '#F8FAFC' }} />
                  <Bar dataKey="count" name="Telemetry Flag Counts" fill="#6B46C1" radius={[8, 8, 0, 0]}>
                    {threatsDistribution.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={idx % 2 === 0 ? '#6B46C1' : '#C8A2FF'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </section>

      {}
      <section ref={featuresRef} className="py-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-4 mb-20">
            <span className="text-[#6B46C1] text-xs font-black uppercase tracking-widest bg-[#E8D9FF] px-4 py-1.5 rounded-full">
              Enterprise Defensive Intelligence
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Advanced Anti-Phishing Safeguards
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl mx-auto">
              Our automated system crosschecks message metrics, domain structures, and emotional triggers to keep you protected.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            
            {/* Card 1 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition duration-200">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">AI Context Analysis</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Evaluates sender addresses, lookalike characters, and generic free mail support templates for spoofing signals.
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition duration-200">
                <Shield className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Phishing Protection</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Flags emotional traps, threatening deadlines, sensitive PIN credentials checks, or unauthorized wire request lines.
              </p>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-[#E8D9FF] text-[#6B46C1] flex items-center justify-center group-hover:scale-110 transition duration-200">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Embedded Link Scanner</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Examines links, shortener redirects, and lookalike brand anchor paths hiding malicious content.
              </p>
            </div>

            {/* Card 4 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition duration-200">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">DKIM / SPF Verification</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Analyzes headers, envelope senders, and SPF validation parameters to detect unauthorized spoofing.
              </p>
            </div>

            {/* Card 5 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition duration-200">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Fraud Score Analyzer</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Calculates risk metrics for each email, giving you a precise breakdown of potential threats.
              </p>
            </div>

            {/* Card 6 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-[#C8A2FF]/40 transition duration-300 space-y-4 relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition duration-200">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Instant Reports</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Compiles detailed PDF-ready audit files on demand so you can archive threat investigations.
              </p>
            </div>

          </div>
        </div>
      </section>

      {}
      <section ref={howItWorksRef} className="py-24 bg-gradient-to-r from-[#FDFBFF] via-[#F6F0FF] to-[#FDFBFF] border-y border-[#C8A2FF]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-20">
            <span className="text-[#6B46C1] text-xs font-bold uppercase tracking-wider bg-[#E8D9FF] px-4 py-1">Step-By-Step Safeguards</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">How MailGuard Protects You</h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Our advanced system works in four simple steps to analyze your emails and keep you safe.
            </p>
          </div>

          {/* Connected Steps Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
            
            {/* Step 1 */}
            <div className="text-center space-y-4 relative">
              <div className="w-16 h-16 rounded-2xl bg-[#6B46C1] text-white flex items-center justify-center text-xl font-bold mx-auto shadow-lg shadow-[#6B46C1]/20">
                01
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">Paste or Upload</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-4">
                Input the sender email details, subject line, and body content, or simply upload a `.eml` file.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center space-y-4 relative">
              <div className="w-16 h-16 rounded-2xl bg-[#805AD5] text-white flex items-center justify-center text-xl font-bold mx-auto shadow-lg shadow-[#805AD5]/20">
                02
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">Automated AI Analysis</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-4">
                MailGuard inspects domains, lookalike senders, shortened redirect URLs, and pressure tactics.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center space-y-4 relative">
              <div className="w-16 h-16 rounded-2xl bg-[#C8A2FF] text-slate-800 flex items-center justify-center text-xl font-bold mx-auto shadow-lg shadow-[#C8A2FF]/20">
                03
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">Indicators Flagged</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-4">
                Risk triggers are isolated, and the email is graded with a custom Fraud Score (0-100%).
              </p>
            </div>

            {/* Step 4 */}
            <div className="text-center space-y-4 relative">
              <div className="w-16 h-16 rounded-2xl bg-[#E8D9FF] text-[#6B46C1] flex items-center justify-center text-xl font-bold mx-auto shadow-lg">
                04
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">Audit Report Generated</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-4">
                Get clear safety statuses, threat indicators, deep AI recommendations, and export options.
              </p>
            </div>

          </div>
        </div>
      </section>

      {}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-20">
            <span className="text-[#6B46C1] text-xs font-bold uppercase tracking-wider bg-[#E8D9FF] px-4 py-1">Community Testimonials</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Loved by Security Experts</h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              See how MailGuard AI helps users stay safe from advanced phishing threats.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            
            {/* Card 1 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                "MailGuard AI immediately detected a suspicious PayPal email that looked identical to a genuine receipt. The lookalike domain analysis is incredibly accurate!"
              </p>
              <div>
                <p className="font-bold text-slate-800 text-sm">Sarah Jenkins</p>
                <p className="text-[11px] text-slate-400 font-semibold uppercase">Finance Lead, TechCorp</p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                "A vital tool for cybersecurity training. The presets are perfect for showing team members exactly what threat markers look like in real time."
              </p>
              <div>
                <p className="font-bold text-slate-800 text-sm">Marcus Drake</p>
                <p className="text-[11px] text-slate-400 font-semibold uppercase">SecOps Specialist</p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                "Simple, responsive, and incredibly fast. The live Gemini connection provides accurate contextual analysis. Outstanding work!"
              </p>
              <div>
                <p className="font-bold text-slate-800 text-sm">Elena Rostova</p>
                <p className="text-[11px] text-slate-400 font-semibold uppercase">Threat Analyst</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {}
      <section className="py-20 bg-slate-50/70 border-t border-[#C8A2FF]/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-16">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Frequently Answered Queries</h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Everything you need to know about MailGuard AI scanning, security heuristics, and deep integrations.
            </p>
          </div>

          <div className="space-y-4">
            
            {/* FAQ 1 */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === 0 ? null : 0)}
                className="w-full flex items-center justify-between p-6 text-left font-bold text-slate-800 text-sm sm:text-base focus:outline-none"
              >
                <span>How accurate is the safety evaluation?</span>
                {openFaqIndex === 0 ? <ChevronUp className="w-5 h-5 text-[#6B46C1]" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </button>
              {openFaqIndex === 0 && (
                <div className="p-6 pt-0 border-t border-slate-50 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/50">
                  Very accurate! Our heuristic model evaluates combinations of sensitive keywords, unverified domains, shortened link behaviors, and pressure tactics. Connecting a real Gemini API Key elevates this further by analyzing advanced semantic spoofing vectors.
                </div>
              )}
            </div>

            {/* FAQ 2 */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === 1 ? null : 1)}
                className="w-full flex items-center justify-between p-6 text-left font-bold text-slate-800 text-sm sm:text-base focus:outline-none"
              >
                <span>Does the scanner archive or store my emails?</span>
                {openFaqIndex === 1 ? <ChevronUp className="w-5 h-5 text-[#6B46C1]" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </button>
              {openFaqIndex === 1 && (
                <div className="p-6 pt-0 border-t border-slate-50 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/50">
                  Absolutely not. All email processing occurs directly in your local browser sandbox context. Your email headers and text bodies are never tracked or saved in our databases.
                </div>
              )}
            </div>

            {/* FAQ 3 */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === 2 ? null : 2)}
                className="w-full flex items-center justify-between p-6 text-left font-bold text-slate-800 text-sm sm:text-base focus:outline-none"
              >
                <span>Can I upload raw corporate .eml files?</span>
                {openFaqIndex === 2 ? <ChevronUp className="w-5 h-5 text-[#6B46C1]" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </button>
              {openFaqIndex === 2 && (
                <div className="p-6 pt-0 border-t border-slate-50 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/50">
                  Yes! Our advanced local parser extracts the sender, subject, and body content from `.eml` files automatically, saving you from manually copying and pasting.
                </div>
              )}
            </div>

            {/* FAQ 4 */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === 3 ? null : 3)}
                className="w-full flex items-center justify-between p-6 text-left font-bold text-slate-800 text-sm sm:text-base focus:outline-none"
              >
                <span>Is MailGuard AI completely free to use?</span>
                {openFaqIndex === 3 ? <ChevronUp className="w-5 h-5 text-[#6B46C1]" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </button>
              {openFaqIndex === 3 && (
                <div className="p-6 pt-0 border-t border-slate-50 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/50">
                  Yes, the entire cloud security suite, local analysis, preset simulations, and report exporter are free to use.
                </div>
              )}
            </div>

          </div>
        </div>
      </section>

      {}
      <section ref={contactRef} className="py-24 relative">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="glass-card rounded-3xl p-8 border border-[#C8A2FF]/40 shadow-2xl space-y-6 relative">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black text-slate-900">Get in Touch</h2>
              <p className="text-xs text-slate-500">
                Have questions or feedback? Drop us a message, and our security response team will get back to you shortly.
              </p>
            </div>

            {contactSubmitted ? (
              <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200 animate-in zoom-in duration-300 space-y-3">
                <Check className="w-12 h-12 bg-[#6B46C1] text-white rounded-full p-2.5 mx-auto" />
                <h3 className="font-extrabold text-slate-800">Support Request Received!</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  We've received your query! Our team is on the case and will reach out to you within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="e.g. Alex Carter"
                    className="w-full text-xs sm:text-sm px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6B46C1]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Your Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="e.g. alex@yourdomain.com"
                    className="w-full text-xs sm:text-sm px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6B46C1]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Message Body
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="How can our cybersecurity experts help you today?"
                    className="w-full text-xs sm:text-sm px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6B46C1]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#6B46C1] to-[#805AD5] hover:opacity-95 text-white py-3.5 rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send Secure Message
                </button>
              </form>
            )}

          </div>
        </div>
      </section>

      {}
      <footer className="bg-slate-900 text-slate-400 py-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            
            {/* Branding Column */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#6B46C1] to-[#C8A2FF] flex items-center justify-center text-white">
                  <Shield className="w-4 h-4" />
                </div>
                <span className="text-lg font-bold text-white">MailGuard AI</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Next-generation cloud security and machine learning suite built to contain phishing and financial invoice fraud before it compromises your systems.
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-3 text-xs">
              <h4 className="font-extrabold text-white uppercase tracking-wider">Navigation</h4>
              <ul className="space-y-2">
                <li>
                  <button onClick={() => scrollToSection(scannerRef, 'home')} className="hover:text-white transition">
                    Email Scanner
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection(featuresRef, 'features')} className="hover:text-white transition">
                    Features Summary
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection(dashboardRef, 'dashboard')} className="hover:text-white transition">
                    Telemetry Logs
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection(howItWorksRef, 'about')} className="hover:text-white transition">
                    How it works
                  </button>
                </li>
              </ul>
            </div>

            {/* Support Information */}
            <div className="space-y-3 text-xs">
              <h4 className="font-extrabold text-white uppercase tracking-wider">Resources</h4>
              <ul className="space-y-2">
                <li><a href="#privacy" className="hover:text-white transition">Privacy Guidelines</a></li>
                <li><a href="#terms" className="hover:text-white transition">Terms of Service</a></li>
                <li><a href="#compliance" className="hover:text-white transition">SOC2 Compliance Info</a></li>
                <li><a href="#docs" className="hover:text-white transition">Developer API Docs</a></li>
              </ul>
            </div>

            {/* Contact Email Block */}
            <div className="space-y-3 text-xs">
              <h4 className="font-extrabold text-white uppercase tracking-wider">Contact Security Desk</h4>
              <p className="text-slate-500 leading-relaxed">
                Report zero-day bypass threats or request enterprise cloud integrations.
              </p>
              <div className="font-bold text-[#C8A2FF]">
                support@mailguard.ai
              </div>
            </div>

          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>Copyright © 2026 MailGuard AI - Enterprise cloud cybersecurity platform. All rights reserved.</p>
            <div className="flex gap-4">
              <span className="hover:text-white cursor-pointer transition">GitHub</span>
              <span className="hover:text-white cursor-pointer transition">LinkedIn</span>
              <span className="hover:text-white cursor-pointer transition">Status Monitor</span>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}