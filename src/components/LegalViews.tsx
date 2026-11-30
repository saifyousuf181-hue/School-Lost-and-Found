import React from 'react';
import { Shield, FileCheck, AlertTriangle, Mail, Phone, MapPin } from 'lucide-react';

export const LegalViews: React.FC<{ view: 'privacy' | 'terms' }> = ({ view }) => {
  if (view === 'terms') {
    return (
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-xs space-y-6 text-slate-700 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Official School Policies
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-heading">
            Terms & Conditions of Service
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Delhi Private School Sharjah &bull; Smart Lost & Found Hub Operating Guidelines
          </p>
        </div>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">1. Authorized Account Usage</h3>
          <p>
            The DPS Sharjah Smart Lost & Found Hub is dedicated solely to students, educators, staff, and administrative guardians of Delhi Private School Sharjah. Any unauthorized attempt to create fraudulent accounts, exploit credentials, or impersonate school personnel will result in formal disciplinary action.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">2. Reporting Lost & Found Property</h3>
          <p>
            All submitted reports must reflect genuine items discovered or lost within the school campus (Classroom Blocks A, B, C, Library, Science Labs, Sports Ground, Bus Yard, or Cafeteria). Users submitting found items are expected to deposit them promptly with the Main Reception or designated supervisor.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">3. Ownership Claims & False Claim Prohibition</h3>
          <p>
            Submitting false, deceptive, or speculative ownership claims for items not belonging to you is strictly prohibited under the DPS Sharjah Code of Student Conduct. All claims undergo administrative review and physical verification against the student's ID card.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">4. Unclaimed Property Policy</h3>
          <p>
            Items remaining unclaimed after ninety (90) instructional school days may be donated to authorized charitable organizations or recycled under the direction of school administration.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">5. Contact Information</h3>
          <p>
            For inquiries regarding property verification:
            <br />
            <strong>Main Administrative Reception:</strong> Delhi Private School Sharjah, Industrial Area 16, Sharjah, UAE
            <br />
            <strong>Email:</strong> reception@dpssharjah.com &bull; <strong>Phone:</strong> +971 6 534 5352
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-xs space-y-6 text-slate-700 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Official School Policies
        </span>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-heading">
          Privacy Policy
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Information Handling & Data Protection at DPS Sharjah Hub
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="font-bold text-slate-900 dark:text-white text-base">1. Information We Collect</h3>
        <p>
          We collect educational account identifiers (student/teacher email address, role designation), item descriptions, loss dates, location references, and photographs or sketch diagrams necessary to locate and verify personal property.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-bold text-slate-900 dark:text-white text-base">2. Purpose of Data Collection</h3>
        <p>
          Collected data is used strictly for internal campus security, item restoration, administrative auditing, and claim authenticity checks. We never sell, monetize, or disclose student information to external advertisers or commercial entities.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-bold text-slate-900 dark:text-white text-base">3. Role-Based Security & Permissions</h3>
        <p>
          Access controls are enforced using cryptographic Firestore Security Rules. Confidential claim notes and audit logs are accessible only to verified school administrators. Other students cannot inspect your private claims or personal identification details.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-bold text-slate-900 dark:text-white text-base">4. Data Retention & Image Storage</h3>
        <p>
          Images are securely stored in private cloud buckets with cryptographic tokens. Once an item is handed over or purged from the database, associated file references are cleared in accordance with school records management.
        </p>
      </section>
    </div>
  );
};
