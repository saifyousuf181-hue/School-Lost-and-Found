import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { logAuditEvent } from '../../lib/audit';
import { validateItemPayload } from '../../lib/sanitization';
import { SketchCanvas } from './SketchCanvas';
import { 
  ItemCategory, 
  ItemType, 
  SchoolLocation, 
  LostFoundItem 
} from '../../types';
import { 
  Upload, 
  FileCheck, 
  AlertCircle, 
  Calendar, 
  MapPin, 
  Tag, 
  Check, 
  ArrowRight,
  ShieldAlert,
  Loader2
} from 'lucide-react';
import { motion } from 'motion/react';

interface ReportItemProps {
  onSuccessRedirect?: (itemId: string) => void;
}

const SCHOOL_LOCATIONS: SchoolLocation[] = [
  'Classroom Block A',
  'Classroom Block B',
  'Classroom Block C',
  'Library',
  'Science Labs',
  'Computer Labs',
  'Main Reception',
  'School Bus Yard',
  'Sports Ground',
  'Cafeteria',
];

const ITEM_CATEGORIES: ItemCategory[] = [
  'Books & Notebooks',
  'Bags & Backpacks',
  'Water Bottles & Lunchboxes',
  'Electronics',
  'Accessories',
  'Sports Equipment',
  'Clothing & Jackets',
  'Other',
];

export const ReportItem: React.FC<ReportItemProps> = ({ onSuccessRedirect }) => {
  const { currentUser, role } = useAuth();
  const { success, error, warning } = useToast();

  const [type, setType] = useState<ItemType>('LOST');
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<ItemCategory>('Books & Notebooks');
  const [location, setLocation] = useState<SchoolLocation>('Library');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [sketchDataUrl, setSketchDataUrl] = useState<string>('');
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate mime type (safe image types only)
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      error('Invalid File Type', 'Please upload a safe image file (.jpg, .jpeg, .png, .webp).');
      return;
    }

    // Max 5MB
    if (file.size > 5 * 1024 * 1024) {
      error('File Too Large', 'Maximum image upload size is 5MB.');
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => setFilePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      error('Authentication Error', 'Please log in to submit a report.');
      return;
    }

    // Comprehensive runtime validation & sanitization
    let validatedData;
    try {
      validatedData = validateItemPayload({
        name,
        description,
        category,
        location,
        date,
      });
    } catch (valErr) {
      warning('Validation Notice', (valErr as Error).message);
      return;
    }

    setIsSubmitting(true);
    setUploadProgress('Preparing report...');

    try {
      let imageUri = '';

      // Upload image to Firebase Storage if provided
      if (selectedFile) {
        setUploadProgress('Uploading item photo securely...');
        try {
          const fileExt = selectedFile.name.split('.').pop() || 'jpg';
          const storagePath = `items/${currentUser.uid}/${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
          const fileRef = ref(storage, storagePath);

          const uploadResult = await uploadBytes(fileRef, selectedFile, {
            contentType: selectedFile.type,
            customMetadata: {
              uploadedBy: currentUser.uid,
              itemType: type,
            },
          });

          imageUri = await getDownloadURL(uploadResult.ref);
        } catch (storageErr) {
          console.warn('Storage upload error, using local preview if available:', storageErr);
          if (filePreview) {
            imageUri = filePreview;
          }
        }
      }

      setUploadProgress('Saving record in Firestore...');
      const qrCodeId = `DPS-${type}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const newItemData: Record<string, any> = {
        name: validatedData.name,
        description: validatedData.description,
        category: validatedData.category as ItemCategory,
        location: validatedData.location as SchoolLocation,
        date: validatedData.date,
        type,
        status: 'AVAILABLE',
        reportedByUid: currentUser.uid,
        reportedByEmail: currentUser.email || 'unknown',
        reportedByRole: role || 'STUDENT',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        qrCodeId,
        serverCreatedAt: serverTimestamp(),
      };

      if (imageUri && imageUri.trim()) {
        newItemData.imageUri = imageUri.trim();
      }

      if (sketchDataUrl && sketchDataUrl.trim()) {
        newItemData.sketchUri = sketchDataUrl.trim();
      }

      const docRef = await addDoc(collection(db, 'items'), newItemData);

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        role || 'STUDENT',
        'ITEM_CREATED',
        'SUCCESS',
        docRef.id,
        `Created ${type} report for: ${name.trim()} (${category}) at ${location}`
      );

      success(
        `${type === 'LOST' ? 'Lost Item Logged' : 'Found Item Registered'}`,
        `Report successfully published with QR ID: ${qrCodeId}`
      );

      // Reset form
      setName('');
      setDescription('');
      setSelectedFile(null);
      setFilePreview(null);
      setSketchDataUrl('');

      if (onSuccessRedirect) {
        onSuccessRedirect(docRef.id);
      }
    } catch (err: unknown) {
      console.error('Failed to submit report:', err);
      error('Submission Error', (err as Error)?.message || 'Could not save item to cloud database.');
    } finally {
      setIsSubmitting(false);
      setUploadProgress('');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto py-4"
    >
      {/* Header card */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-heading">
              Report an Item
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              File an official DPS Sharjah lost or found incident record.
            </p>
          </div>

          {/* Type Toggle: Sliding Red-to-Green indicator box */}
          <div className="relative flex items-center bg-slate-200/90 dark:bg-slate-900 p-1.5 rounded-2xl sm:rounded-full border border-slate-300 dark:border-slate-700/50 shadow-inner self-start sm:self-auto select-none transition-colors">
            {/* Sliding & color-morphing active box */}
            <motion.div
              animate={{
                x: type === 'LOST' ? '0%' : '100%',
                backgroundColor: type === 'LOST' ? '#e11d48' : '#059669',
                boxShadow: type === 'LOST'
                  ? '0 6px 18px 0 rgba(225, 29, 72, 0.45)'
                  : '0 6px 18px 0 rgba(5, 150, 105, 0.45)',
              }}
              transition={{
                x: { type: 'spring', stiffness: 320, damping: 28 },
                backgroundColor: { duration: 0.45, ease: 'easeInOut' },
                boxShadow: { duration: 0.45, ease: 'easeInOut' },
              }}
              className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl sm:rounded-full pointer-events-none"
            />

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setType('LOST')}
              className={`relative z-10 w-36 sm:w-40 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer text-center ${
                type === 'LOST'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              I Lost an Item
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setType('FOUND')}
              className={`relative z-10 w-36 sm:w-40 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer text-center ${
                type === 'FOUND'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              I Found an Item
            </motion.button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Item Name *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="e.g., Cambridge Physics Grade 10 Textbook, Blue Camelbak Bottle"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Category & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                School Location *
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value as SchoolLocation)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {SCHOOL_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Date of Incident */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              Date {type === 'LOST' ? 'Lost' : 'Found'} *
            </label>
            <input
              type="date"
              required
              max={new Date().toISOString().split('T')[0]}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-64 px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Detailed Description *
            </label>
            <textarea
              required
              rows={4}
              maxLength={1000}
              placeholder="Provide color, brand, model, scratches, exact bench or room number in DPS Sharjah, and any special identifier..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-y"
            />
            <span className="text-[11px] text-slate-400 block text-right mt-1">
              {description.length}/1000 characters
            </span>
          </div>

          {/* Photo Upload Section */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-emerald-600" />
              Item Photo (Optional but recommended)
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border border-dashed border-emerald-200 dark:border-slate-700 rounded-2xl bg-emerald-50/20 dark:bg-slate-800/40">
              {filePreview ? (
                <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
                  <img src={filePreview} alt="Item preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setFilePreview(null);
                    }}
                    className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-full text-xs shadow-md"
                    title="Remove image"
                  >
                    &times;
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-emerald-100/60 dark:bg-slate-800 flex items-center justify-center text-emerald-600 dark:text-slate-400 shrink-0">
                  <Upload className="w-7 h-7" />
                </div>
              )}

              <div className="flex-1 text-center sm:text-left">
                <input
                  type="file"
                  id="item-photo-input"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="item-photo-input"
                  className="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 cursor-pointer shadow-xs transition-colors"
                >
                  {selectedFile ? 'Change Photo' : 'Select Photo from Device'}
                </label>
                <p className="text-[11px] text-slate-500 mt-1">
                  Supported formats: JPG, PNG, WEBP (Max 5MB). Strictly student safe images only.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Sketch Canvas */}
          <div className="pt-2">
            <SketchCanvas onSave={(dataUrl) => setSketchDataUrl(dataUrl)} />
          </div>

          {/* Submission status bar */}
          {uploadProgress && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>{uploadProgress}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center gap-2 px-7 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white transition-all shadow-md ${
                type === 'LOST'
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
              } disabled:opacity-50 cursor-pointer`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Recording Report...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Submit {type === 'LOST' ? 'Lost Item' : 'Found Item'} Report
                </>
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};
