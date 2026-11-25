const fs = require('fs');
const path = require('path');
const assert = require('assert');

let passed = 0;
let total = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    console.log(`  ✓ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`);
    console.error(`    ${err.message}`);
  }
}

console.log('====================================================');
console.log('TESTING WEB SUBSCRIPTION MODE & DISABLED IN-APP PAYMENTS');
console.log('====================================================\n');

// 1. App.tsx checks
console.log('1. Checking App.tsx (Disabled in-app payment routes)');
const appPath = path.join(__dirname, '..', 'App.tsx');
const appContent = fs.readFileSync(appPath, 'utf8');

test('PaymentNative route is commented out in App.tsx', () => {
  assert(
    appContent.includes('{/* <Stack.Screen name="PaymentNative"'),
    'PaymentNative Stack.Screen should be commented out'
  );
  const uncommented = appContent
    .split('\n')
    .filter((line) => line.includes('<Stack.Screen name="PaymentNative"'))
    .filter((line) => !line.trim().startsWith('{/*'));
  assert(uncommented.length === 0, 'PaymentNative Stack.Screen must not be active');
});

test('CertificatePaymentNative route is commented out in App.tsx', () => {
  assert(
    appContent.includes('{/* <Stack.Screen name="CertificatePaymentNative"'),
    'CertificatePaymentNative Stack.Screen should be commented out'
  );
  const uncommented = appContent
    .split('\n')
    .filter((line) => line.includes('<Stack.Screen name="CertificatePaymentNative"'))
    .filter((line) => !line.trim().startsWith('{/*'));
  assert(uncommented.length === 0, 'CertificatePaymentNative Stack.Screen must not be active');
});

// 2. Preserved implementations check
console.log('\n2. Verifying Implementation Files are Preserved');
const sheetPath = path.join(__dirname, '..', 'components', 'SubscriptionBottomSheet.tsx');
const paymentPath = path.join(__dirname, '..', 'screens', 'PaymentNativeScreens.tsx');
const certPayPath = path.join(__dirname, '..', 'screens', 'CertificatePaymentNativeScreen.tsx');

test('SubscriptionBottomSheet.tsx exists and is intact', () => {
  assert(fs.existsSync(sheetPath), 'SubscriptionBottomSheet.tsx must exist');
  const content = fs.readFileSync(sheetPath, 'utf8');
  assert(content.includes('export function SubscriptionBottomSheet'), 'Must export SubscriptionBottomSheet');
  assert(content.includes('TEMPORARILY DISABLED'), 'Contains temporary disable notice');
});

test('PaymentNativeScreens.tsx exists and is intact', () => {
  assert(fs.existsSync(paymentPath), 'PaymentNativeScreens.tsx must exist');
  const content = fs.readFileSync(paymentPath, 'utf8');
  assert(content.includes('export function PaymentNativeScreen'), 'Must export PaymentNativeScreen');
  assert(content.includes('TEMPORARILY DISABLED'), 'Contains temporary disable notice');
});

test('CertificatePaymentNativeScreen.tsx exists and is intact', () => {
  assert(fs.existsSync(certPayPath), 'CertificatePaymentNativeScreen.tsx must exist');
  const content = fs.readFileSync(certPayPath, 'utf8');
  assert(content.includes('export function CertificatePaymentNativeScreen'), 'Must export CertificatePaymentNativeScreen');
  assert(content.includes('TEMPORARILY DISABLED'), 'Contains temporary disable notice');
});

// 3. Web Subscription Notice & Context
console.log('\n3. Checking SubscriptionSheetContext and WebSubscriptionNoticeModal');
const contextPath = path.join(__dirname, '..', 'context', 'SubscriptionSheetContext.tsx');
const contextContent = fs.readFileSync(contextPath, 'utf8');
const modalPath = path.join(__dirname, '..', 'components', 'WebSubscriptionNoticeModal.tsx');

test('SubscriptionSheetContext comments out SubscriptionBottomSheet', () => {
  assert(
    contextContent.includes('{/* <SubscriptionBottomSheet'),
    'SubscriptionBottomSheet rendering must be commented out'
  );
  assert(
    contextContent.includes('WebSubscriptionNoticeModal'),
    'Must import and render WebSubscriptionNoticeModal'
  );
});

test('WebSubscriptionNoticeModal.tsx displays informational guidance without redirect', () => {
  assert(fs.existsSync(modalPath), 'WebSubscriptionNoticeModal.tsx must exist');
  const modalContent = fs.readFileSync(modalPath, 'utf8');
  assert(modalContent.includes('IBYAPA.com'), 'Displays IBYAPA.com text');
  assert(!modalContent.includes('Linking.openURL'), 'Must not call Linking.openURL (no external redirect)');
  assert(!modalContent.includes('handleOpenWebsite'), 'Must not have open website handler');
});

// 4. GateModalContext check
console.log('\n4. Checking GateModalContext');
const gatePath = path.join(__dirname, '..', 'context', 'GateModalContext.tsx');
const gateContent = fs.readFileSync(gatePath, 'utf8');

test('GateModalContext displays IBYAPA.com guidance without redirect', () => {
  assert(gateContent.includes('IBYAPA.com'), 'Displays IBYAPA.com pill/notice');
  assert(!gateContent.includes('Linking.openURL'), 'Must not call Linking.openURL (no external redirect)');
});

// 5. CertificateNativeScreen check
console.log('\n5. Checking CertificateNativeScreen');
const certScreenPath = path.join(__dirname, '..', 'screens', 'CertificateNativeScreen.tsx');
const certScreenContent = fs.readFileSync(certScreenPath, 'utf8');

test('CertificateNativeScreen directs to website for payment without redirect', () => {
  assert(certScreenContent.includes('IBYAPA.com'), 'Mentions IBYAPA.com');
  assert(!certScreenContent.includes('Linking.openURL'), 'Must not call Linking.openURL');
  assert(
    certScreenContent.includes('{/* <PrimaryButton') && certScreenContent.includes('CertificatePaymentNative'),
    'In-app CertificatePaymentNative navigation is commented out'
  );
});

// 6. ProfileNativeScreen check
console.log('\n6. Checking ProfileNativeScreen');
const profilePath = path.join(__dirname, '..', 'screens', 'ProfileNativeScreen.tsx');
const profileContent = fs.readFileSync(profilePath, 'utf8');

test('ProfileNativeScreen mentions IBYAPA.com', () => {
  assert(profileContent.includes('IBYAPA.com'), 'Displays IBYAPA.com in subscription section');
});

// 7. i18n Dictionaries check
console.log('\n7. Checking i18n Dictionaries');
const dictPath = path.join(__dirname, '..', 'i18n', 'dictionaries.ts');
const dictContent = fs.readFileSync(dictPath, 'utf8');

test('English dictionary directs users to IBYAPA.com', () => {
  assert(dictContent.includes('Please visit our official website IBYAPA.com to purchase or renew your subscription.'), 'English gate message updated');
  assert(dictContent.includes("'subscription.visitWebsite': 'OK'"), 'English acknowledge label is OK');
});

test('Kinyarwanda dictionary directs users to IBYAPA.com', () => {
  assert(dictContent.includes('Sura urubuga rwacu rwemewe IBYAPA.com kugira ngo ugure cyangwa uvugurure ifatabuguzi ryawe.'), 'Kinyarwanda gate message updated');
  assert(dictContent.includes("'subscription.visitWebsite': 'Sawa'"), 'Kinyarwanda acknowledge label is Sawa');
});

test('French dictionary directs users to IBYAPA.com', () => {
  assert(dictContent.includes('Veuillez visiter notre site officiel IBYAPA.com pour acheter ou renouveler votre abonnement.'), 'French gate message updated');
  assert(dictContent.includes("'subscription.visitWebsite': 'OK'"), 'French acknowledge label is OK');
});

console.log('\n====================================================');
console.log(`TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('====================================================');

if (passed !== total) {
  process.exit(1);
}
