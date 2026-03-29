export interface LegalSection {
  title: string;
  content: string;
}

export interface LegalPage {
  key: string;
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
}

const COMPANY = "iDigitalZone";
const ADDRESS = "Rohini Sector 16, New Delhi, India";
const EMAIL = "Idigitalzone01@gmail.com";
const APP_NAME = "iDigitalZone";


export const legalPages: Record<string, LegalPage> = {
  privacy: {
    key: "privacy",
    title: "Privacy Policy",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. Introduction",
        content: `This Privacy Policy explains how ${COMPANY}, operating the mobile application "${APP_NAME}" ("App", "we", "us", "our"), collects, uses, stores, shares, and protects the personal information of its users ("you", "your", "User"). By accessing or using our App, you consent to the practices described herein.\n\nThis policy is published in compliance with the Information Technology Act, 2000, the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, and other applicable laws of India.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. Information We Collect",
        content: `We collect the following categories of information:\n\na) Personal Information Provided by You:\n- Full name, email address, and phone number during registration.\n- Profile photograph (optional), uploaded and stored via a secure cloud service.\n- Date of birth, provided during identity verification.\n- Referral or sponsor codes used or shared by you.\n\nb) Financial & Identity Verification Data:\n- Bank account details (account holder name, bank name, account number, IFSC code) for payout processing.\n- PAN (Permanent Account Number) for identity and tax compliance verification.\n- UTR (Unique Transaction Reference) or transaction ID submitted as proof of payment for wallet top-ups.\n- Purchase history, wallet balance, coin balance, and transaction records.\n- Payment information processed through secure third-party payment gateways (e.g., Stripe).\n\nc) Business Information (for Meta Ads services):\n- Business name, owner name, contact details, location, website, and social media links.\n- Business type, industry, operational details, target audience demographics, and marketing preferences.\n- Video files uploaded for ad campaign setup.\n\nd) Device & Technical Data:\n- Device type, operating system, unique device identifiers.\n- Push notification tokens for delivering notifications.\n- IP address, browser type, and usage analytics.\n\ne) Usage & Communication Data:\n- Pages visited, features used, time spent on the App.\n- Chat messages, images, and file attachments shared through in-app support.\n- Spin & Win activity including spin history and rewards earned.`,
      },
      {
        title: "3. Purpose of Data Collection",
        content: `We use the collected information for the following purposes:\n- To create and manage your account and authenticate your identity.\n- To verify your identity through bank details and PAN for payout and compliance purposes.\n- To process purchases, subscriptions, and service bookings.\n- To manage your wallet balance (rupees and coins), process payouts, and apply applicable taxes.\n- To administer the referral and reward programme, including welcome bonuses, referral bonuses, and multi-level commissions.\n- To operate the Spin & Win reward feature and track earned rewards.\n- To send push notifications regarding order updates, chat messages, spin unlocks, and wallet activity.\n- To provide customer support via in-app chat and resolve disputes.\n- To process and verify UPI payments using transaction references.\n- To detect, prevent, and address fraud, abuse, and security incidents.\n- To comply with applicable laws, regulations, and legal obligations.`,
      },
      {
        title: "4. Data Storage & Security",
        content: `Your data is stored securely using Firebase (Google Cloud Platform) with industry-standard encryption and access controls. Profile photos are stored using Cloudinary, a secure cloud-based media management service. Chat images and file attachments are stored within Firebase alongside your messages. We implement reasonable security practices as required under Indian law, including:\n- Encrypted data transmission using TLS/SSL.\n- Secure authentication using Firebase Authentication.\n- Passwords are never stored in plain text.\n- Access controls limiting data access to authorised personnel only.\n- Regular security audits and monitoring.\n\nWhile we take all reasonable measures to protect your data, no system is entirely secure. We cannot guarantee absolute security of your information transmitted over the internet.`,
      },
      {
        title: "5. Data Sharing & Disclosure",
        content: `We do not sell, rent, or trade your personal information to third parties. We may share your data in the following circumstances:\n- With payment processors (e.g., Stripe) to facilitate wallet top-up transactions.\n- With cloud infrastructure providers (e.g., Google/Firebase) for data storage and processing.\n- With media storage providers (e.g., Cloudinary) for profile photo storage.\n- When required by law, regulation, legal process, or governmental request.\n- To enforce our Terms & Conditions or protect the rights, property, or safety of ${COMPANY}, our users, or the public.\n- In the event of a merger, acquisition, or sale of assets, your data may be transferred as part of the business transaction.`,
      },
      {
        title: "6. Data Retention",
        content: `We retain your personal information for as long as your account is active or as necessary to provide services to you. Upon account deletion, we will delete your personal data within a reasonable period, except where retention is required for legal, regulatory, or legitimate business purposes such as fraud prevention and dispute resolution.`,
      },
      {
        title: "7. Account Deletion",
        content: `You may permanently delete your account at any time through the App by navigating to Profile > Settings > Delete Account. Account deletion requires password re-authentication for security.\n\nUpon deletion, the following data is permanently removed:\n- Your user profile, including name, email, phone, and photo.\n- Wallet transactions, earnings, and coin records.\n- Chat messages and attachments.\n- Orders and service requests.\n- Notifications and push tokens.\n- Network and referral records.\n- Bank details and PAN information.\n- Payout records and expense records.\n\nThis action is irreversible. Once deleted, your account and all associated data cannot be recovered.`,
      },
      {
        title: "8. Your Rights",
        content: `Subject to applicable Indian law, you have the right to:\n- Access the personal information we hold about you.\n- Request correction of inaccurate or incomplete personal data.\n- Request deletion of your account and associated data (see Account Deletion section above).\n- Withdraw consent for data processing (which may limit your ability to use certain features).\n- Lodge a complaint with the relevant data protection authority.\n\nTo exercise any of these rights, please contact us at ${EMAIL}.`,
      },
      {
        title: "9. Cookies & Tracking",
        content: `The App may use local storage and similar technologies to enhance user experience, maintain session state, and analyse usage patterns. You may manage your preferences through your device settings. Disabling certain features may affect the functionality of the App.`,
      },
      {
        title: "10. Third-Party Links",
        content: `Our App may contain links to third-party websites or services (including social media platforms). We are not responsible for the privacy practices, content, or security of such third-party platforms. We encourage you to review their privacy policies independently.`,
      },
      {
        title: "11. Children's Privacy",
        content: `Our App is not intended for use by individuals under the age of 18. We do not knowingly collect personal information from minors. If we become aware that a minor has provided personal data, we will take steps to delete such information promptly.`,
      },
      {
        title: "12. Changes to This Policy",
        content: `We reserve the right to modify this Privacy Policy at any time. Any changes will be communicated through the App or via email notification. Continued use of the App after such changes constitutes your acceptance of the revised policy. We recommend reviewing this policy periodically.`,
      },
      {
        title: "13. Grievance Officer",
        content: `In accordance with the Information Technology Act, 2000 and the rules made thereunder, the contact details of the Grievance Officer are as follows:\n\nName: ${COMPANY}\nAddress: ${ADDRESS}\nEmail: ${EMAIL}\n\nThe Grievance Officer shall address your concerns within 30 days of receipt of a written complaint.`,
      },
      {
        title: "14. Governing Law",
        content: `This Privacy Policy shall be governed by and construed in accordance with the laws of India. Any disputes arising out of or in connection with this policy shall be subject to the exclusive jurisdiction of the courts in New Delhi, India.`,
      },
    ],
  },

  terms: {
    key: "terms",
    title: "Terms & Conditions",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. Acceptance of Terms",
        content: `These Terms & Conditions ("Terms") govern your use of the ${APP_NAME} mobile application ("App") operated by ${COMPANY} ("Company", "we", "us", "our"). By downloading, installing, or using the App, you agree to be bound by these Terms. If you do not agree, you must discontinue use of the App immediately.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. Eligibility",
        content: `You must be at least 18 years of age and a resident of India to use this App. By using the App, you represent and warrant that you meet these eligibility requirements and have the legal capacity to enter into a binding agreement.`,
      },
      {
        title: "3. Account Registration",
        content: `To access certain features, you must create an account by providing accurate, current, and complete information. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities conducted under your account. You must notify us immediately of any unauthorised use of your account.\n\nWe reserve the right to suspend or terminate accounts that contain false or misleading information, or that are used in violation of these Terms.`,
      },
      {
        title: "4. Services Offered",
        content: `The App provides the following services:\n- Digital marketing services including Meta Ads management for Business Owners and Direct Sellers.\n- Premium OTT application subscriptions.\n- In-app wallet system with rupee balance and coin rewards.\n- Referral and reward programme with multi-level commission structure.\n- Spin & Win reward feature for earning bonus coins.\n- Admin-initiated payouts of earned funds to verified bank accounts.\n- Bank account and PAN verification for secure payouts.\n- Customer support via in-app chat and WhatsApp.\n\nAll services are subject to availability and may be modified, suspended, or discontinued at our sole discretion.`,
      },
      {
        title: "5. Wallet System",
        content: `The App features a dual-currency wallet system:\n\na) Rupee Balance: Funds added by the user through payment gateway or UPI, or credited through coin redemption, referral bonuses, or commissions. This balance is used for purchasing services and subscriptions within the App.\n\nb) Coins (DiZi Coins): Earned through the Spin & Win feature. Coins can be redeemed at the rate of 100 coins = \u20B910. Coins have no cash value outside the App and cannot be directly withdrawn.\n\nThe Company reserves the right to modify coin conversion rates, reward amounts, and wallet policies at any time with prior notice.`,
      },
      {
        title: "6. Purchases & Payments",
        content: `All purchases within the App are made using the wallet rupee balance. Funds can be added to the wallet via:\n- Stripe, a PCI-DSS compliant third-party payment gateway.\n- UPI transfer to our designated UPI ID, with transaction verification via UTR/Transaction ID submission.\n\nPrices for services are displayed in Indian Rupees (\u20B9) and are inclusive of applicable taxes unless stated otherwise. By making a purchase, you agree that the transaction is final, subject to the Refund & Cancellation Policy.`,
      },
      {
        title: "7. Payouts",
        content: `Earnings from referral bonuses, welcome bonuses, and multi-level commissions are displayed as your Available Earning Balance. Payouts are initiated exclusively by the admin and transferred to your verified bank account.\n\n- Users cannot initiate payouts or withdrawals themselves.\n- Payouts are limited to your available earning balance.\n- Bank account details must be verified by admin before payouts can be processed.\n- You will be notified when a payout has been sent.\n\nThe Company is not responsible for delays caused by banking systems. Please refer to our Payout Policy for complete details.`,
      },
      {
        title: "8. Bank & PAN Verification",
        content: `To receive payouts, users are required to provide their bank account details and PAN (Permanent Account Number). This information is used solely for:\n- Verifying your identity for secure fund transfers.\n- Complying with tax regulations and anti-money laundering requirements.\n- Processing payouts to your verified bank account.\n\nBank details and PAN are subject to admin verification. Once verified, these details are locked and cannot be modified without admin approval to prevent fraud.`,
      },
      {
        title: "9. Spin & Win",
        content: `The App features a Spin & Win reward system where users can earn DiZi Coins:\n- Spins are earned when an order is completed by the admin.\n- Each spin awards a random number of coins (1-50 DiZi Coins).\n- Coins earned through spins can be redeemed to wallet rupee balance.\n- The Spin & Win feature is purely reward-based and does not constitute gambling, lottery, or any game of chance involving monetary stakes.\n- The Company reserves the right to modify spin rewards, eligibility, and availability at any time.`,
      },
      {
        title: "10. Prohibited Conduct",
        content: `You agree not to:\n- Use the App for any unlawful, fraudulent, or malicious purpose.\n- Create multiple accounts to exploit the referral system or promotional offers.\n- Provide false or misleading information during registration, bank verification, or transactions.\n- Attempt to manipulate wallet balances, coin rewards, or referral systems.\n- Submit false UTR numbers or fraudulent payment proofs.\n- Use automated scripts, bots, or other means to interact with the App.\n- Reverse-engineer, decompile, or attempt to extract the source code of the App.\n- Harass, abuse, or threaten other users or Company personnel through the chat system.\n- Circumvent or attempt to circumvent any security measures implemented in the App.\n\nViolation of these terms may result in immediate account suspension or permanent termination, forfeiture of wallet balance and coins, and legal action as deemed appropriate.`,
      },
      {
        title: "11. Account Deletion",
        content: `You may delete your account at any time through Profile > Settings > Delete Account. Account deletion requires password re-authentication. Upon deletion, all your data including profile information, wallet history, orders, chats, bank details, and referral records are permanently removed. This action cannot be undone.\n\nAny pending payouts will be cancelled upon account deletion. We recommend contacting admin to process any outstanding earnings before deleting your account.`,
      },
      {
        title: "12. Intellectual Property",
        content: `All content, design, graphics, logos, trademarks, and software associated with the App are the exclusive property of ${COMPANY} and are protected under applicable intellectual property laws of India. You are granted a limited, non-exclusive, non-transferable, revocable licence to use the App for personal, non-commercial purposes. Any unauthorised reproduction, distribution, or modification of the App's content is strictly prohibited.`,
      },
      {
        title: "13. Limitation of Liability",
        content: `To the maximum extent permitted by law:\n- The App and its services are provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied.\n- ${COMPANY} shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the App.\n- Our total liability for any claim arising out of these Terms shall not exceed the amount paid by you to the Company in the 12 months preceding the claim.\n- We are not liable for losses arising from third-party payment gateway failures, network issues, or force majeure events.`,
      },
      {
        title: "14. Indemnification",
        content: `You agree to indemnify, defend, and hold harmless ${COMPANY}, its directors, officers, employees, and agents from any claims, losses, damages, liabilities, and expenses (including legal fees) arising from your use of the App, violation of these Terms, or infringement of any third-party rights.`,
      },
      {
        title: "15. Account Suspension & Termination",
        content: `We reserve the right to suspend or terminate your account at any time, with or without notice, for any reason including but not limited to:\n- Violation of these Terms & Conditions.\n- Fraudulent or suspicious activity.\n- Abuse of the referral or wallet system.\n- Submission of false bank details, PAN, or payment proofs.\n- Non-compliance with applicable laws.\n\nUpon termination, your right to use the App ceases immediately. Any pending payouts may be cancelled, and wallet balances may be forfeited in cases of fraud or policy violation.`,
      },
      {
        title: "16. Modifications to Terms",
        content: `We reserve the right to modify these Terms at any time. Changes will be effective upon posting within the App. Continued use of the App after modifications constitutes acceptance of the revised Terms. We recommend reviewing these Terms periodically.`,
      },
      {
        title: "17. Governing Law & Dispute Resolution",
        content: `These Terms shall be governed by the laws of India. Any dispute arising out of or in connection with these Terms shall first be attempted to be resolved through good-faith negotiation. If unresolved, disputes shall be subject to the exclusive jurisdiction of the courts in New Delhi, India.`,
      },
      {
        title: "18. Contact Information",
        content: `For any questions or concerns regarding these Terms, please contact:\n\n${COMPANY}\nAddress: ${ADDRESS}\nEmail: ${EMAIL}`,
      },
    ],
  },

  refund: {
    key: "refund",
    title: "Refund & Cancellation Policy",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. Overview",
        content: `This Refund & Cancellation Policy ("Policy") outlines the terms governing refunds, cancellations, and returns for all transactions made through the ${APP_NAME} mobile application ("App") operated by ${COMPANY}.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. Wallet Top-Up Refunds",
        content: `Funds added to the in-app wallet via payment gateway or UPI are generally non-refundable once credited to the wallet balance. However, refunds for wallet top-ups may be considered in the following circumstances:\n- Duplicate transactions caused by payment gateway errors.\n- Unauthorised transactions reported within 48 hours.\n- Funds credited but not reflected in the wallet balance due to technical errors.\n- UPI payment verified but wallet not credited due to system issues.\n\nRefund requests for wallet top-ups must be submitted within 7 days of the transaction by contacting us at ${EMAIL}. Approved refunds will be processed to the original payment method within 7-10 business days.`,
      },
      {
        title: "3. Service Purchase Cancellation",
        content: `a) Meta Ads Services (Business Owner & Direct Seller):\n- Cancellation requests must be submitted before work on the service has commenced.\n- Once the service delivery has begun, cancellations are not permitted and no refund shall be issued.\n- If an order is rejected by admin, the full amount is automatically refunded to your wallet balance.\n- Partial refunds may be considered on a case-by-case basis if the service is substantially incomplete.\n\nb) OTT/Premium App Subscriptions:\n- Subscription requests, once confirmed and processed, are non-refundable.\n- If a subscription service is unavailable or cannot be fulfilled, a full refund will be issued to the wallet balance.\n- If an order is cancelled by admin, the full amount is automatically refunded to your wallet balance.\n\nAll cancellation requests must be communicated through the in-app chat or by emailing ${EMAIL}.`,
      },
      {
        title: "4. Payout Adjustments",
        content: `Payouts are initiated exclusively by the admin and processed to verified bank accounts. If a payout cannot be completed due to banking issues:\n- The payout amount is restored to the user's wallet balance.\n- A correction transaction will appear in the wallet history.\n\nThe Company is not responsible for delays caused by external banking systems.`,
      },
      {
        title: "5. Non-Refundable Items",
        content: `The following are non-refundable under any circumstances:\n- DiZi Coins earned through the Spin & Win feature or referral programme.\n- Wallet balance consumed for completed service purchases.\n- Services that have been fully delivered and marked as completed.\n- Administrative fees or charges, if any.\n- Referral bonuses and commission earnings already credited.`,
      },
      {
        title: "6. Fraudulent Transactions",
        content: `If we determine that a refund request is fraudulent, involves misuse of the system (including submission of false UTR numbers or payment proofs), or violates our Terms & Conditions, we reserve the right to deny the refund and take appropriate action, including account suspension or termination.`,
      },
      {
        title: "7. How to Request a Refund",
        content: `To request a refund or cancellation:\n1. Open the App and navigate to the in-app chat support.\n2. Provide your transaction details, order ID, and reason for the request.\n3. Alternatively, email us at ${EMAIL} with the subject line "Refund Request - [Your Order ID]".\n\nAll refund requests are reviewed within 3-5 business days. You will be notified of the outcome via the App or email.`,
      },
      {
        title: "8. Modifications to This Policy",
        content: `We reserve the right to modify this Refund & Cancellation Policy at any time. Changes will be effective upon posting within the App. Continued use of the App constitutes acceptance of the revised policy.`,
      },
    ],
  },

  withdrawal: {
    key: "withdrawal",
    title: "Payout Policy",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. Overview",
        content: `This Payout Policy governs the disbursement of earned funds from the ${APP_NAME} mobile application ("App") operated by ${COMPANY}. Payouts are initiated exclusively by the admin and transferred to your verified bank account.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. Eligibility for Payouts",
        content: `To be eligible for payouts, you must:\n- Have a registered and verified account on the App.\n- Have earned funds through referral bonuses, welcome bonuses, or multi-level commissions.\n- Have your bank account details verified by admin.\n- Have an account in good standing with no pending investigations or policy violations.`,
      },
      {
        title: "3. Payout Process",
        content: `a) Admin-Initiated Payouts:\n- Payouts are initiated exclusively by the admin team.\n- Users cannot request or initiate payouts themselves.\n- The admin reviews your available earning balance and processes the payout to your verified bank account.\n\nb) Earning Balance:\n- Your earning balance is calculated as: Total Earnings (commissions + bonuses) minus Total Payouts already sent.\n- Only your earned funds are eligible for payout, not deposited wallet balance.\n\nc) Notification:\n- You will receive a notification when a payout has been processed.\n- Payout details including amount and bank information are recorded in your Payout History.`,
      },
      {
        title: "4. Bank Account Requirement",
        content: `To receive payouts, you must provide verified bank account details:\n- Account holder name, bank name, account number, and IFSC code.\n- Bank details must be verified by admin before payouts can be processed.\n- Once verified, bank details are locked and cannot be modified without admin approval to prevent fraud.`,
      },
      {
        title: "5. Processing Timeline",
        content: `Processing Timeline:\n- Admin review and payout initiation: At the admin's discretion.\n- Fund transfer after initiation: 1-5 business days depending on banking systems.\n- The Company is not liable for delays caused by banking infrastructure.`,
      },
      {
        title: "6. Restrictions & Limitations",
        content: `- Payouts are limited to your available earning balance.\n- Wallet coins cannot be directly paid out. Coins must first be redeemed to rupee balance (100 coins = \u20B910).\n- Bank account details must be verified by admin before first payout.\n- The Company reserves the right to impose payout limits or additional verification requirements at its discretion.\n- Payouts are not permitted from accounts under investigation for fraud or policy violations.`,
      },
      {
        title: "7. Fraud Prevention",
        content: `To maintain the integrity of the payout system, we implement the following measures:\n- Verification of earning records against account activity.\n- Monitoring for unusual patterns in referral and commission activity.\n- Verification of bank details before processing.\n- The Company reserves the right to delay, deny, or reverse payouts if fraudulent activity is suspected.\n\nAccounts found engaging in fraudulent activities will be permanently suspended, and legal action may be pursued under applicable Indian law.`,
      },
      {
        title: "8. Changes to Payout Policy",
        content: `We reserve the right to modify this Payout Policy, including processing procedures and eligibility requirements, at any time. Changes will be communicated through the App. Continued use of the App after changes constitutes acceptance of the revised policy.`,
      },
      {
        title: "9. Contact",
        content: `For queries related to payouts, please contact:\n\n${COMPANY}\nEmail: ${EMAIL}\nAddress: ${ADDRESS}`,
      },
    ],
  },

  referral: {
    key: "referral",
    title: "Referral & Reward Policy",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. Overview",
        content: `This Referral & Reward Policy ("Policy") governs the referral programme and reward system offered by ${COMPANY} through the ${APP_NAME} mobile application ("App"). By participating in the referral programme, you agree to the terms outlined herein.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. How the Referral Programme Works",
        content: `a) Unique Member ID (DE ID):\n- Each registered user is assigned a unique member ID (e.g., DE01, DE02) upon account creation.\n- This ID serves as your referral code and unique identifier within the App.\n- You can share your DE ID with friends and family via the "Invite & Earn" section.\n\nb) Applying a Sponsor Code:\n- New users can enter a sponsor's DE ID during the sign-up process.\n- A sponsor code can only be applied once, at the time of registration.\n- Self-referrals (using your own DE ID) are prohibited and will not be rewarded.`,
      },
      {
        title: "3. Referral Bonuses",
        content: `a) Welcome Bonus:\n- When a new user who registered using your sponsor code (DE ID) makes their first deposit of \u20B9500 or more, they receive a Welcome Bonus of \u20B920 credited to their wallet rupee balance.\n\nb) Referral Bonus:\n- When a user you referred makes their first deposit of \u20B9500 or more, you receive a Referral Bonus of \u20B920 credited to your wallet rupee balance.\n\nc) Multi-Level Commission:\n- When a referred user (or their downline) completes a purchase, commissions are distributed as follows:\n  - Level 1 (Direct Sponsor): 5% of the order value.\n  - Level 2 (Sponsor's Sponsor): 2.5% of the order value.\n  - Level 3 (Third-level upline): 1% of the order value.\n- Commissions are credited to the wallet rupee balance upon order completion.\n- Commission is only distributed once per order (duplicate prevention is enforced).\n\nd) Bonus and commission amounts are configurable by the Company and may change at any time with prior notice.`,
      },
      {
        title: "4. Spin & Win Rewards",
        content: `a) How Spins Are Earned:\n- Users earn spins when an order they placed is marked as completed by the admin.\n- Each completed order earns one spin.\n\nb) Spin Rewards:\n- Each spin awards a random number of DiZi Coins (1-50 coins per spin).\n- Coins earned through spins are credited to your wallet coin balance.\n- Coins can be redeemed at the rate of 100 coins = \u20B910.\n\nc) Important Notes:\n- The Spin & Win feature is purely reward-based and does not constitute gambling, lottery, or any game of chance involving monetary stakes.\n- Spins have no expiry date.\n- The Company reserves the right to modify spin rewards, eligibility, and availability at any time.`,
      },
      {
        title: "5. My Network",
        content: `The App allows users to build and view their referral network:\n- Users can register new members directly from the "Invite & Earn" section.\n- The network displays direct downline members (users who used your DE ID as sponsor code).\n- Registered members and their details are visible in your network.\n- Earning activity shows commission and bonus history from your network.`,
      },
      {
        title: "6. Fraud Prevention & Fair Use",
        content: `The Company takes fraud prevention seriously. The following activities are strictly prohibited:\n- Creating multiple accounts to generate fake referrals or earn duplicate bonuses.\n- Using bots, scripts, or automated tools to distribute referral codes.\n- Colluding with others to generate fraudulent referral rewards or commissions.\n- Providing incentives to users solely for the purpose of signing up without genuine intent to use the App.\n- Exploiting bugs or vulnerabilities in the referral or commission system.\n\nConsequences of Violation:\n- Immediate forfeiture of all earned coins, bonuses, and wallet balance.\n- Account suspension or permanent termination.\n- Recovery of any funds or benefits obtained through fraudulent means.\n- Legal action under applicable Indian law.`,
      },
      {
        title: "7. Clarification: No Gambling or Betting",
        content: `The referral programme, commission system, and Spin & Win feature are not a lottery, gambling, betting, or game of chance. Referral rewards are earned through legitimate referral activity and purchase transactions. Spin rewards are earned through completed orders and serve as a bonus incentive. There is no element of monetary risk involved. This programme fully complies with Indian laws governing promotional schemes.`,
      },
      {
        title: "8. Programme Modification & Termination",
        content: `The Company reserves the right to:\n- Modify the referral bonus amounts, commission percentages, spin rewards, or programme rules at any time.\n- Suspend or terminate the referral programme temporarily or permanently.\n- Revoke rewards that were earned through violations of this Policy.\n\nAny changes will be communicated through the App. Continued participation after changes constitutes acceptance of the revised terms.`,
      },
      {
        title: "9. Tax Implications",
        content: `Referral bonuses and commissions are credited as wallet rupee balance. Once paid out, the amount is subject to applicable taxes as outlined in our Payout Policy. Users are solely responsible for reporting any income earned through the referral programme as required by Indian tax laws.`,
      },
      {
        title: "10. Contact",
        content: `For questions regarding the referral programme, please contact:\n\n${COMPANY}\nEmail: ${EMAIL}\nAddress: ${ADDRESS}`,
      },
    ],
  },

  disclaimer: {
    key: "disclaimer",
    title: "Disclaimer",
    lastUpdated: "17 March 2026",
    sections: [
      {
        title: "1. General Disclaimer",
        content: `The information and services provided through the ${APP_NAME} mobile application ("App") by ${COMPANY} are offered on an "as is" and "as available" basis. While we strive to ensure accuracy and reliability, we make no representations or warranties of any kind, express or implied, regarding the completeness, accuracy, reliability, suitability, or availability of the App or the services offered.\n\nRegistered Address: ${ADDRESS}\nContact Email: ${EMAIL}`,
      },
      {
        title: "2. Service Disclaimer",
        content: `a) Meta Ads Services:\n- Results from digital marketing campaigns (including Meta/Facebook Ads) depend on multiple factors outside our control, including market conditions, ad policies, audience behaviour, and platform algorithms.\n- We do not guarantee specific outcomes, returns on investment, or performance metrics for any marketing service.\n- Business Owner and Direct Seller service categories may have different deliverables and timelines.\n\nb) OTT/Premium App Subscriptions:\n- Subscription services are provided through third-party platforms. Availability, pricing, and features are subject to the policies of the respective platform providers.\n- ${COMPANY} acts as a facilitator and is not the direct provider of OTT content.`,
      },
      {
        title: "3. Financial Disclaimer",
        content: `- The wallet system, coin rewards, referral bonuses, multi-level commissions, and payout facility are proprietary features of the App and are not regulated financial products.\n- DiZi Coins are virtual credits with no intrinsic monetary value and do not constitute currency, securities, or financial instruments.\n- Wallet balances do not earn interest and are not insured by any government agency.\n- Tax deductions on payouts are applied as per prevailing rates and government regulations. The tax percentage may change without prior notice based on changes in Indian tax laws.\n- Referral commissions and bonuses are subject to change and are not guaranteed income.\n- ${COMPANY} is not a banking institution, payment bank, or non-banking financial company (NBFC). The wallet feature is solely for facilitating transactions within the App.`,
      },
      {
        title: "4. No Gambling or Betting",
        content: `${APP_NAME} does not offer or facilitate any form of gambling, betting, lottery, lucky draw, or game of chance. The referral reward system is purely performance-based, rewarding users for genuine referrals that result in purchases. The Spin & Win feature awards bonus coins for completed orders and does not involve any monetary risk or stake from the user. No element of luck or random chance involving monetary stakes is involved in earning rewards.`,
      },
      {
        title: "5. Third-Party Disclaimer",
        content: `The App integrates with or links to third-party services, including but not limited to:\n- Stripe (payment processing)\n- Firebase/Google Cloud (data storage and authentication)\n- Cloudinary (profile photo storage)\n- UPI payment networks (deposit processing)\n- Meta/Facebook (advertising platform for Meta Ads services)\n\nWe are not responsible for the availability, accuracy, or security of third-party services. Your use of third-party services is governed by their respective terms and privacy policies. Any disputes with third-party providers must be resolved directly with them.`,
      },
      {
        title: "6. Accuracy of Information",
        content: `We endeavour to keep all information on the App accurate and up to date. However, we do not warrant that:\n- All information is free from errors or omissions.\n- The App will be uninterrupted, timely, or free from technical issues.\n- Defects will be corrected within a specified timeframe.\n\nAny reliance you place on information provided through the App is at your own risk.`,
      },
      {
        title: "7. Limitation of Liability",
        content: `To the fullest extent permitted by applicable law, ${COMPANY}, its directors, officers, employees, affiliates, and agents shall not be liable for:\n- Any direct, indirect, incidental, special, consequential, or punitive damages.\n- Loss of profits, revenue, data, or business opportunities.\n- Damages arising from unauthorised access to your account or data.\n- Damages resulting from interruption, delay, or failure of the App.\n- Damages arising from the conduct of any third party on or through the App.\n\nIn no event shall our total aggregate liability exceed the amount paid by you to the Company in the 12 months preceding the claim.`,
      },
      {
        title: "8. Force Majeure",
        content: `${COMPANY} shall not be held liable for any failure or delay in performing obligations under this agreement due to circumstances beyond our reasonable control, including but not limited to natural disasters, pandemics, government actions, regulatory changes, internet or telecommunications failures, cyber attacks, power outages, or civil unrest.`,
      },
      {
        title: "9. Account Suspension",
        content: `${COMPANY} reserves the right to suspend or terminate user accounts for misuse, fraud, policy violations, or any activity deemed harmful to the platform or its users. In such cases:\n- Pending payouts may be cancelled.\n- Wallet balances and coins may be forfeited.\n- The Company is not obligated to provide compensation for suspended or terminated accounts involved in policy violations.`,
      },
      {
        title: "10. Regulatory Compliance",
        content: `${COMPANY} operates in compliance with applicable Indian laws and regulations, including:\n- Information Technology Act, 2000\n- Consumer Protection Act, 2019\n- Goods and Services Tax Act, 2017\n- Prevention of Money Laundering Act, 2002 (where applicable)\n\nWe reserve the right to modify our policies and practices to ensure continued compliance with evolving regulations.`,
      },
      {
        title: "11. Changes to This Disclaimer",
        content: `This Disclaimer may be updated from time to time. The latest version will always be available within the App. Continued use of the App after any modifications constitutes your acceptance of the revised Disclaimer.`,
      },
      {
        title: "12. Contact Information",
        content: `For any questions or concerns regarding this Disclaimer, please contact:\n\n${COMPANY}\nAddress: ${ADDRESS}\nEmail: ${EMAIL}`,
      },
    ],
  },
};

export const legalPageOrder = ["privacy", "terms", "refund", "withdrawal", "referral", "disclaimer"] as const;

export function getLegalPage(key: string): LegalPage | undefined {
  return legalPages[key];
}
