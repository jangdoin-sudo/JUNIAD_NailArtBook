import React, { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import {
  Sparkles,
  Camera,
  Image as ImageIcon,
  Plus,
  Search,
  Trophy,
  TrendingUp,
  Database,
  Download,
  Upload,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  RotateCcw,
  Palette,
  Gem,
  FileText,
  AlertCircle,
  CheckCircle2,
  Store,
  Home,
  Star,
  Instagram,
  Layers,
  Settings,
} from 'lucide-react';
import { editIcon, editObject, repeatEditObject } from './sdk/beauty/edit-contract';
import { mountReorder, ReorderController } from './sdk/motion/reorder';
import JSZip from 'jszip';

// ============================================================================
// 1. Constants & Utility Helpers
// ============================================================================

const DB_NAME = 'NailArtbookMultiShopDB';
const DB_VERSION = 1;
const STORE_SHOPS = 'shops';
const STORE_SETS = 'sets';
const STORE_SALES = 'sales';

const sanitizeFileName = (name) =>
  (name || '우리샵')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

const formatKRW = (amount) => `${(Number(amount) || 0).toLocaleString('ko-KR')}원`;

const getCurrentYearMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const getTodayDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

// SVG sample nail board generator (zero external image dependencies)
const createSampleNailImage = (title, palette, styleType) => {
  const [bg1, bg2, n1, n2, n3, n4, n5] = palette;
  const nailShapes = [n1, n2, n3, n4, n5]
    .map((color, idx) => {
      const x = 75 + idx * 118;
      const accent =
        styleType === 'tweed'
          ? `<path d="M${x - 18} 95 L${x + 18} 95 M${x - 18} 112 L${x + 18} 112 M${x - 6} 62 L${x - 6} 145 M${x + 8} 62 L${x + 8} 145" stroke="rgba(255,255,255,0.45)" stroke-width="2" />
             <circle cx="${x}" cy="138" r="5" fill="#FFFDF9" opacity="0.95"/>`
          : styleType === 'magnet'
          ? `<ellipse cx="${x}" cy="100" rx="18" ry="30" fill="rgba(255,235,238,0.3)" transform="rotate(-18 ${x} 100)"/>
             <circle cx="${x + 10}" cy="78" r="2.5" fill="#FFFFFF" opacity="0.85"/>`
          : `<ellipse cx="${x}" cy="128" rx="19" ry="18" fill="rgba(255,255,255,0.45)"/>
             <polygon points="${x},88 ${x + 5},98 ${x},108 ${x - 5},98" fill="#FFFDF9" opacity="0.92"/>`;

      return `
        <g filter="url(#shadow)">
          <rect x="${x - 30}" y="42" width="60" height="122" rx="30" ry="30" fill="${color}" stroke="rgba(255,255,255,0.68)" stroke-width="2"/>
          <rect x="${x - 20}" y="52" width="10" height="44" rx="5" fill="rgba(255,255,255,0.28)"/>
          ${accent}
        </g>
      `;
    })
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="720" height="240" viewBox="0 0 720 240">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#2D2424" flood-opacity="0.16"/>
        </filter>
      </defs>
      <rect width="720" height="240" fill="url(#bg)"/>
      <text x="24" y="218" font-family="sans-serif" font-size="14" font-weight="600" fill="#5D4E4E" opacity="0.72">${title}</text>
      ${nailShapes}
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const getInitialSeedData = () => {
  const shopId = 'shop_sample_1';
  const shops = [
    {
      id: shopId,
      name: '샘플 네일샵',
      memo: '꼼꼼한 1:1 케어 · 이달의 아트',
      instagram: 'sample_nailbook',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ];

  const sets = [
    {
      id: 'set_sample_1',
      shopId,
      month: '2026-12',
      title: '1번 겨울 트위드 & 진주 5종',
      price: 75000,
      memo: '연말 모임 예약 1위 디자인. 포인트 2개 시술 기준 약 70분 소요.',
      image: createSampleNailImage(
        'WINTER TWEED & PEARL',
        ['#F7EFEA', '#EADCD4', '#F3ECE7', '#B89B8F', '#F3ECE7', '#C9B2A6', '#F3ECE7'],
        'tweed'
      ),
      designs: [
        {
          id: 'd_1',
          name: '1번 엄지 (트위드)',
          gels: '아이즈미 밀크시럽 02, 화이트 라이너',
          parts: '반진주 3mm, 골드 체인',
          extraPrice: 0,
        },
        {
          id: 'd_2',
          name: '2번 검지 (진주 포인트)',
          gels: '캔디 딥그린, 매트탑',
          parts: '반진주 5mm',
          extraPrice: 5000,
        },
      ],
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'set_sample_2',
      shopId,
      month: '2026-12',
      title: '2번 버건디 자석젤 5종',
      price: 68000,
      memo: '손이 하얘 보이는 딥와인 벨벳 마그넷 세트.',
      image: createSampleNailImage(
        'BURGUNDY MAGNETIC',
        ['#F2E6E8', '#E2CDD2', '#7E2A3C', '#9E3D52', '#641F2E', '#9E3D52', '#7E2A3C'],
        'magnet'
      ),
      designs: [
        {
          id: 'd_3',
          name: '1번 풀컬러 자석',
          gels: '더젤 버건디벨벳 마그넷',
          parts: '실버 참 2ea',
          extraPrice: 0,
        },
      ],
      createdAt: '2026-12-02T11:30:00.000Z',
    },
    {
      id: 'set_sample_3',
      shopId,
      month: '2026-11',
      title: '3번 시럽 그라데이션 & 파츠',
      price: 65000,
      memo: '데일리 오피스 네일로 재방문 고객 선호도 높음.',
      image: createSampleNailImage(
        'SYRUP GRADATION & PARTS',
        ['#FAF2F0', '#EFE0DC', '#F4CFC8', '#EAB8B0', '#F4CFC8', '#E3A79E', '#F4CFC8'],
        'syrup'
      ),
      designs: [
        {
          id: 'd_4',
          name: '엄지 스톤 포인트',
          gels: '프롬더네일 복숭아시럽 14',
          parts: 'V컷 스톤, 골드 프레임',
          extraPrice: 5000,
        },
      ],
      createdAt: '2026-11-05T09:15:00.000Z',
    },
  ];

  const sales = [
    {
      id: 'sale_1',
      shopId,
      setId: 'set_sample_1',
      date: '2026-12-18',
      amount: 80000,
      payment: '카드',
      memo: '진주 파츠 추가 (+5,000원)',
    },
    {
      id: 'sale_2',
      shopId,
      setId: 'set_sample_1',
      date: '2026-12-16',
      amount: 75000,
      payment: '계좌이체',
      memo: '기본 시술',
    },
    {
      id: 'sale_3',
      shopId,
      setId: 'set_sample_1',
      date: '2026-12-12',
      amount: 75000,
      payment: '카드',
      memo: '지인 소개 방문',
    },
    {
      id: 'sale_4',
      shopId,
      setId: 'set_sample_2',
      date: '2026-12-17',
      amount: 68000,
      payment: '카드',
      memo: '기본 자석젤',
    },
    {
      id: 'sale_5',
      shopId,
      setId: 'set_sample_2',
      date: '2026-12-14',
      amount: 73000,
      payment: '현금',
      memo: '하트 마그넷 + 오버레이 추가',
    },
    {
      id: 'sale_6',
      shopId,
      setId: 'set_sample_3',
      date: '2026-11-28',
      amount: 65000,
      payment: '카드',
      memo: '기본 시술',
    },
  ];

  return { shops, sets, sales };
};

// ============================================================================
// 2. IndexedDB Wrapper (Shop-Isolated Multi-Store)
// ============================================================================

const openDB = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('이 브라우저는 로컬 DB(IndexedDB)를 지원하지 않습니다.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_SHOPS)) {
        db.createObjectStore(STORE_SHOPS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETS)) {
        const setsStore = db.createObjectStore(STORE_SETS, { keyPath: 'id' });
        setsStore.createIndex('shopId', 'shopId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SALES)) {
        const salesStore = db.createObjectStore(STORE_SALES, { keyPath: 'id' });
        salesStore.createIndex('shopId', 'shopId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const dbGetAll = async (storeName: string): Promise<any[]> => {
  const db = await openDB();
  return new Promise<any[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
};

const dbPut = async (storeName: string, item: any) => {
  const db = await openDB();
  return new Promise<IDBValidKey>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).put(item);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const dbPutMany = async (storeName: string, items: any[]) => {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    items.forEach((item) => store.put(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

const dbDelete = async (storeName: string, id: IDBValidKey) => {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
};

const sha256Hex = async (data) => {
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

const validateBackupZip = async (zip) => {
  const entries = Object.values(zip.files) as JSZip.JSZipObject[];
  if (entries.length > 2000) throw new Error('백업 파일 수가 허용 범위를 초과합니다.');
  const allowedNames = /^(shop\.json|sets\.json|sales\.json|backup\.manifest\.json|images\/[\w.-]+\.(jpg|jpeg|png|svg))$/;
  if (entries.some((entry) => !entry.dir && !allowedNames.test(entry.name))) {
    throw new Error('백업에 허용되지 않은 파일이 포함되어 있습니다.');
  }
  let imageBytes = 0;
  for (const entry of entries) {
    if (entry.dir || !entry.name.startsWith('images/')) continue;
    const image = await entry.async('uint8array');
    imageBytes += image.byteLength;
    if (image.byteLength > 12 * 1024 * 1024) {
      throw new Error('백업 이미지가 허용 크기(12MB)를 초과합니다.');
    }
  }
  if (imageBytes > 80 * 1024 * 1024) throw new Error('백업 이미지 총 크기가 너무 큽니다.');

  const manifestEntry = zip.file('backup.manifest.json');
  if (!manifestEntry) {
    return { verified: false, legacy: true };
  }
  const manifest = JSON.parse(await manifestEntry.async('string'));
  if (manifest.algorithm !== 'SHA-256' || !manifest.files || typeof manifest.files !== 'object') {
    throw new Error('백업 무결성 manifest 형식이 올바르지 않습니다.');
  }
  const required = ['shop.json', 'sets.json', 'sales.json'];
  for (const name of required) {
    if (!manifest.files[name]) throw new Error(`무결성 manifest에 ${name} 정보가 없습니다.`);
  }
  const dataEntries = entries.filter(
    (entry) => !entry.dir && entry.name !== 'backup.manifest.json',
  );
  if (Object.keys(manifest.files).length !== dataEntries.length) {
    throw new Error('백업 파일 목록과 무결성 manifest가 일치하지 않습니다.');
  }
  for (const entry of dataEntries) {
    const expected = manifest.files[entry.name];
    if (!expected) throw new Error(`${entry.name}의 무결성 정보가 없습니다.`);
    const actual = await sha256Hex(await entry.async('uint8array'));
    if (actual !== expected) throw new Error(`${entry.name}의 무결성 검증에 실패했습니다.`);
  }
  return { verified: true, legacy: false, manifest };
};

const dataURLtoBlob = (dataUrl) => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  if (parts[0].includes(';base64')) {
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new Blob([u8arr], { type: mime });
  }
  return new Blob([decodeURIComponent(parts[1])], { type: mime });
};

const blobToDataURL = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

// ============================================================================
// 3. Real-Time Horizontal Crop Camera & Album Crop Modal
// ============================================================================

const ASPECT_OPTIONS = [
  { id: '3:1', label: '3:1 슬림', ratio: 3 / 1 },
  { id: '16:6', label: '16:6 기본', ratio: 16 / 6 },
  { id: '16:9', label: '16:9 와이드', ratio: 16 / 9 },
];

function HorizontalCropModal({ mode, initialImage, onClose, onConfirm }) {
  const [selectedRatio, setSelectedRatio] = useState(ASPECT_OPTIONS[1]);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isReady, setIsReady] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(0);
  const [offsetX, setOffsetX] = useState(0);

  const videoRef = useRef(null);
  const cropBoxRef = useRef(null);
  const streamRef = useRef(null);
  const albumImgRef = useRef(null);

  useEffect(() => {
    if (mode !== 'camera') return;
    let active = true;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error(
            '이 브라우저에서는 카메라 API를 사용할 수 없습니다. 앨범에서 불러오기를 이용해주세요.'
          );
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play().catch(() => {});
            setIsReady(true);
          };
        }
      } catch (err) {
        setErrorMsg(
          err.name === 'NotAllowedError'
            ? '카메라 권한이 거부되었습니다. 브라우저 설정에서 허용해주세요.'
            : err.message || '카메라를 시작할 수 없습니다.'
        );
      }
    };

    startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [mode]);

  const handleCameraShutter = () => {
    const video = videoRef.current;
    const cropBox = cropBoxRef.current;
    if (!video || !cropBox || !video.videoWidth || !video.videoHeight) return;

    const videoRect = video.getBoundingClientRect();
    const cropRect = cropBox.getBoundingClientRect();

    const videoAspect = video.videoWidth / video.videoHeight;
    const displayAspect = videoRect.width / videoRect.height;

    let renderWidth = videoRect.width;
    let renderHeight = videoRect.height;
    let offsetLeft = 0;
    let offsetTop = 0;

    if (videoAspect > displayAspect) {
      renderHeight = videoRect.height;
      renderWidth = renderHeight * videoAspect;
      offsetLeft = (renderWidth - videoRect.width) / 2;
    } else {
      renderWidth = videoRect.width;
      renderHeight = renderWidth / videoAspect;
      offsetTop = (renderHeight - videoRect.height) / 2;
    }

    const scaleX = video.videoWidth / renderWidth;
    const scaleY = video.videoHeight / renderHeight;

    const relX = cropRect.left - videoRect.left + offsetLeft;
    const relY = cropRect.top - videoRect.top + offsetTop;

    const sx = Math.max(0, relX * scaleX);
    const sy = Math.max(0, relY * scaleY);
    const sWidth = Math.min(video.videoWidth - sx, cropRect.width * scaleX);
    const sHeight = Math.min(video.videoHeight - sy, cropRect.height * scaleY);

    const outWidth = Math.min(1200, Math.round(sWidth));
    const outHeight = Math.round(outWidth / selectedRatio.ratio);

    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, outWidth, outHeight);

    setCapturedUrl(canvas.toDataURL('image/jpeg', 0.85));
  };

  const handleAlbumCrop = () => {
    const img = albumImgRef.current;
    const cropBox = cropBoxRef.current;
    if (!img || !cropBox || !img.naturalWidth) return;

    const imgRect = img.getBoundingClientRect();
    const cropRect = cropBox.getBoundingClientRect();

    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;

    const sx = (cropRect.left - imgRect.left) * scaleX;
    const sy = (cropRect.top - imgRect.top) * scaleY;
    const sWidth = cropRect.width * scaleX;
    const sHeight = cropRect.height * scaleY;

    const outWidth = 1080;
    const outHeight = Math.round(outWidth / selectedRatio.ratio);

    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outWidth, outHeight);
    ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, outWidth, outHeight);

    setCapturedUrl(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950 flex flex-col max-w-[480px] mx-auto"
      {...editObject({ id: 'camera.crop', kind: 'popup' })}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white bg-neutral-950/90 z-20">
        <button
          onClick={onClose}
          className="p-2 rounded-full hover:bg-white/10 active:scale-95 transition"
          aria-label="닫기"
        >
          <X className="w-5 h-5" />
        </button>
        <span className="text-sm font-semibold tracking-tight">
          {capturedUrl
            ? '촬영 결과 확인'
            : mode === 'camera'
            ? '가로 크롭 촬영'
            : '사진 가로 크롭'}
        </span>
        <div className="w-9" />
      </div>

      <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
        {capturedUrl ? (
          <div className="w-full px-4 flex flex-col items-center gap-4">
            <div className="w-full rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-neutral-900">
              <img src={capturedUrl} alt="크롭 결과" className="w-full h-auto block" />
            </div>
            <p className="text-xs text-neutral-300 text-center">
              가이드라인 안쪽 영역만 압축 저장됩니다.
            </p>
          </div>
        ) : errorMsg ? (
          <div className="px-6 text-center text-white flex flex-col items-center gap-3">
            <AlertCircle className="w-10 h-10 text-rose-400" />
            <p className="text-sm leading-relaxed text-neutral-200">{errorMsg}</p>
            <button
              onClick={onClose}
              className="mt-2 px-5 py-2.5 rounded-full bg-white text-neutral-900 text-sm font-semibold"
            >
              돌아가기
            </button>
          </div>
        ) : (
          <>
            {mode === 'camera' ? (
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center overflow-hidden">
                <img
                  ref={albumImgRef}
                  src={initialImage}
                  alt="원본"
                  className="max-w-full max-h-full object-contain transition-transform duration-75 select-none pointer-events-none"
                  style={{ transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})` }}
                />
              </div>
            )}

            <div className="absolute inset-0 pointer-events-none flex items-center justify-center px-3">
              <div
                ref={cropBoxRef}
                className="w-full rounded-xl border-2 border-rose-200/90 relative"
                style={{
                  aspectRatio: `${selectedRatio.ratio} / 1`,
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.58)',
                }}
              >
                <div className="absolute -top-0.5 -left-0.5 w-4 h-4 border-t-4 border-l-4 border-white rounded-tl-md" />
                <div className="absolute -top-0.5 -right-0.5 w-4 h-4 border-t-4 border-r-4 border-white rounded-tr-md" />
                <div className="absolute -bottom-0.5 -left-0.5 w-4 h-4 border-b-4 border-l-4 border-white rounded-bl-md" />
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 border-b-4 border-r-4 border-white rounded-br-md" />
                <div className="absolute inset-0 grid grid-cols-5">
                  <div className="border-r border-white/25" />
                  <div className="border-r border-white/25" />
                  <div className="border-r border-white/25" />
                  <div className="border-r border-white/25" />
                  <div />
                </div>
              </div>
            </div>

            <div className="absolute top-4 left-0 right-0 text-center pointer-events-none">
              <span className="inline-block px-3 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white/90 text-xs">
                네일 팁 5개를 가로 칸에 맞춰주세요
              </span>
            </div>
          </>
        )}
      </div>

      <div className="bg-neutral-950 px-5 pt-4 pb-7 text-white z-20 flex flex-col gap-4">
        {!capturedUrl && !errorMsg && (
          <>
            <div className="flex items-center justify-center gap-2">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedRatio(opt)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                    selectedRatio.id === opt.id
                      ? 'bg-rose-300 text-neutral-950 font-semibold'
                      : 'bg-white/10 text-neutral-300 hover:bg-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {mode === 'album' && (
              <div className="flex flex-col gap-2 px-1">
                <div className="flex items-center gap-3 text-xs text-neutral-300">
                  <span className="w-10">확대</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 accent-rose-300"
                  />
                </div>
                <div className="flex items-center gap-3 text-xs text-neutral-300">
                  <span className="w-10">상하</span>
                  <input
                    type="range"
                    min="-220"
                    max="220"
                    step="2"
                    value={offsetY}
                    onChange={(e) => setOffsetY(parseFloat(e.target.value))}
                    className="flex-1 accent-rose-300"
                  />
                </div>
                <div className="flex items-center gap-3 text-xs text-neutral-300">
                  <span className="w-10">좌우</span>
                  <input
                    type="range"
                    min="-220"
                    max="220"
                    step="2"
                    value={offsetX}
                    onChange={(e) => setOffsetX(parseFloat(e.target.value))}
                    className="flex-1 accent-rose-300"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {capturedUrl ? (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCapturedUrl(null)}
              className="flex-1 py-3.5 rounded-2xl bg-white/10 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <RotateCcw className="w-4 h-4" />
              다시 맞추기
            </button>
            <button
              onClick={() => onConfirm(capturedUrl)}
              className="flex-1 py-3.5 rounded-2xl bg-rose-300 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Check className="w-4 h-4" />
              이 사진 사용
            </button>
          </div>
        ) : !errorMsg ? (
          <div className="flex justify-center">
            {mode === 'camera' ? (
              <button
                onClick={handleCameraShutter}
                disabled={!isReady}
                className="p-1.5 rounded-full border-4 border-white/80 disabled:opacity-40 active:scale-95 transition"
                aria-label="촬영"
              >
                <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center">
                  <Camera className="w-6 h-6 text-neutral-900" />
                </div>
              </button>
            ) : (
              <button
                onClick={handleAlbumCrop}
                className="w-full py-3.5 rounded-2xl bg-rose-300 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <Check className="w-4 h-4" />
                현재 영역으로 자르기
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ============================================================================
// 4. Main App Component (Multi-Shop Hub + Inside-Shop Tabs)
// ============================================================================

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [shops, setShops] = useState([]);
  const [allSets, setAllSets] = useState([]);
  const [allSales, setAllSales] = useState([]);

  // Currently selected shop (null = Multi-Shop Hub first screen)
  const [activeShopId, setActiveShopId] = useState(null);
  const [activeTab, setActiveTab] = useState('designs'); // 'designs' | 'favorites' | 'analytics' | 'settings'
  const [editingFavorites, setEditingFavorites] = useState(false);

  // Shop add/edit modal
  const [isShopModalOpen, setIsShopModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [shopForm, setShopForm] = useState({ name: '', memo: '', instagram: '' });

  // Filters inside shop
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('ALL');

  // Set detail & modals
  const [detailSetId, setDetailSetId] = useState(null);
  const [isSetFormOpen, setIsSetFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [setForm, setSetForm] = useState({
    month: getCurrentYearMonth(),
    title: '',
    price: '',
    memo: '',
    image: '',
    designs: [],
  });

  // Individual design modal inside a set
  const [isDesignModalOpen, setIsDesignModalOpen] = useState(false);
  const [editingDesignId, setEditingDesignId] = useState(null);
  const [designForm, setDesignForm] = useState({
    name: '',
    gels: '',
    parts: '',
    extraPrice: '',
    photo: '',
  });

  // Sale modal
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [saleForm, setSaleForm] = useState({
    setId: '',
    date: getTodayDate(),
    amount: '',
    payment: '카드',
    memo: '',
  });

  // Crop modal (target: 'set' | 'design' | 'quickCamera')
  const [cropModal, setCropModal] = useState({
    open: false,
    mode: 'camera',
    initialImage: null,
    target: 'set',
  });

  // Confirm dialog (never use window.confirm)
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2600);
  }, []);

  const [isBackupWorking, setIsBackupWorking] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const albumInputRef = useRef(null);
  const designAlbumRef = useRef(null);
  const zipInputRef = useRef(null);
  const artListRef = useRef<HTMLDivElement | null>(null);
  const reorderControllerRef = useRef<ReorderController | null>(null);
  const reorderCommitRef = useRef<(ids: string[]) => Promise<void>>(async () => {});

  useEffect(() => {
    const onInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setShowInstallGuide(false);
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const installApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    setShowInstallGuide(true);
  };

  // Load all data from IndexedDB
  const loadAll = useCallback(async () => {
    try {
      let sList = await dbGetAll(STORE_SHOPS);
      let stList = await dbGetAll(STORE_SETS);
      let slList = await dbGetAll(STORE_SALES);

      if (sList.length === 0 && stList.length === 0 && slList.length === 0) {
        const seedFlag = localStorage.getItem('nail_artbook_seeded_v1');
        if (!seedFlag) {
          const seed = getInitialSeedData();
          for (const sh of seed.shops) await dbPut(STORE_SHOPS, sh);
          for (const st of seed.sets) await dbPut(STORE_SETS, st);
          for (const sl of seed.sales) await dbPut(STORE_SALES, sl);
          localStorage.setItem('nail_artbook_seeded_v1', 'true');
          sList = seed.shops;
          stList = seed.sets;
          slList = seed.sales;
        }
      }

      sList.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      stList.sort(
        (a, b) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
          (b.month || '').localeCompare(a.month || '') ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
      slList.sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') || (b.id || '').localeCompare(a.id || '')
      );

      setShops(sList);
      setAllSets(stList);
      setAllSales(slList);
    } catch (err) {
      console.error(err);
      showToast('데이터를 불러오는 중 오류가 발생했습니다.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Derived data for active shop
  const activeShop = useMemo(
    () => shops.find((sh) => sh.id === activeShopId) || null,
    [shops, activeShopId]
  );

  const shopSets = useMemo(
    () => (activeShopId ? allSets.filter((s) => s.shopId === activeShopId) : []),
    [allSets, activeShopId]
  );

  const shopSales = useMemo(
    () => (activeShopId ? allSales.filter((sl) => sl.shopId === activeShopId) : []),
    [allSales, activeShopId]
  );

  const shopSummaries = useMemo(() => {
    const map = {};
    for (const sh of shops) {
      const setsForShop = allSets.filter((s) => s.shopId === sh.id);
      const salesForShop = allSales.filter((sl) => sl.shopId === sh.id);
      const totalDesigns = setsForShop.reduce(
        (acc, item) => acc + (Array.isArray(item.designs) ? item.designs.length : 0),
        0
      );
      const totalRevenue = salesForShop.reduce((acc, sl) => acc + (Number(sl.amount) || 0), 0);
      map[sh.id] = {
        setCount: setsForShop.length,
        designCount: totalDesigns,
        salesCount: salesForShop.length,
        totalRevenue,
      };
    }
    return map;
  }, [shops, allSets, allSales]);

  const activeDetailSet = useMemo(
    () => shopSets.find((s) => s.id === detailSetId) || null,
    [shopSets, detailSetId]
  );

  const statsBySet = useMemo(() => {
    const map = {};
    for (const s of shopSets) map[s.id] = { count: 0, revenue: 0 };
    for (const sl of shopSales) {
      if (!map[sl.setId]) map[sl.setId] = { count: 0, revenue: 0 };
      map[sl.setId].count += 1;
      map[sl.setId].revenue += Number(sl.amount) || 0;
    }
    return map;
  }, [shopSets, shopSales]);

  const monthOptions = useMemo(() => {
    const unique = Array.from(new Set(shopSets.map((s) => s.month).filter(Boolean)));
    unique.sort((a, b) => b.localeCompare(a));
    return ['ALL', ...unique];
  }, [shopSets]);

  const filteredSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopSets.filter((item) => {
      if (activeTab === 'favorites' && !item.favorite) return false;
      if (selectedMonth !== 'ALL' && item.month !== selectedMonth) return false;
      if (!q) return true;
      const inDesigns = (item.designs || []).some(
        (d) =>
          (d.name || '').toLowerCase().includes(q) ||
          (d.gels || '').toLowerCase().includes(q) ||
          (d.parts || '').toLowerCase().includes(q)
      );
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.memo || '').toLowerCase().includes(q) ||
        inDesigns
      );
    });
  }, [shopSets, selectedMonth, searchQuery, activeTab]);

  const runViewTransition = (update: () => void) => {
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };
    if (!transitionDocument.startViewTransition) {
      update();
      return;
    }
    transitionDocument.startViewTransition(() => flushSync(update));
  };

  const openArtDetail = (id: string) => {
    runViewTransition(() => setDetailSetId(id));
  };

  const closeArtDetail = () => {
    runViewTransition(() => setDetailSetId(null));
  };

  const analyticsData = useMemo(() => {
    const currentMonth = getCurrentYearMonth();
    let thisMonthRevenue = 0;
    let totalRevenue = 0;
    for (const sl of shopSales) {
      const amt = Number(sl.amount) || 0;
      totalRevenue += amt;
      if ((sl.date || '').startsWith(currentMonth)) thisMonthRevenue += amt;
    }
    const rankedSets = shopSets
      .map((s) => ({
        ...s,
        salesCount: statsBySet[s.id]?.count || 0,
        totalRevenue: statsBySet[s.id]?.revenue || 0,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue || b.salesCount - a.salesCount);
    const maxRevenue = rankedSets.length > 0 ? rankedSets[0].totalRevenue : 0;
    const topSet = rankedSets.length > 0 && rankedSets[0].totalRevenue > 0 ? rankedSets[0] : null;
    return {
      thisMonthRevenue,
      totalRevenue,
      totalCount: shopSales.length,
      rankedSets,
      maxRevenue,
      topSet,
    };
  }, [shopSets, shopSales, statsBySet]);

  const approxShopMB = useMemo(() => {
    try {
      const bytes = new Blob([JSON.stringify(shopSets), JSON.stringify(shopSales)]).size;
      return (bytes / (1024 * 1024)).toFixed(2);
    } catch {
      return '0.00';
    }
  }, [shopSets, shopSales]);

  // ============================================================================
  // Handlers: Shops
  // ============================================================================

  const openAddShop = () => {
    setEditingShop(null);
    setShopForm({ name: '', memo: '', instagram: '' });
    setIsShopModalOpen(true);
  };

  const openEditShop = (shop) => {
    setEditingShop(shop);
    setShopForm({
      name: shop.name || '',
      memo: shop.memo || '',
      instagram: shop.instagram || '',
    });
    setIsShopModalOpen(true);
  };

  const handleSaveShop = async (e) => {
    e.preventDefault();
    if (!shopForm.name.trim()) {
      showToast('샵 이름을 입력해주세요.', 'error');
      return;
    }
    const shopObj = {
      id: editingShop ? editingShop.id : generateId('shop'),
      name: shopForm.name.trim(),
      memo: shopForm.memo.trim(),
      instagram: shopForm.instagram.trim().replace(/^@/, ''),
      createdAt: editingShop ? editingShop.createdAt : new Date().toISOString(),
    };
    await dbPut(STORE_SHOPS, shopObj);
    setIsShopModalOpen(false);
    await loadAll();
    if (!editingShop) {
      setActiveShopId(shopObj.id);
      setActiveTab('designs');
      setDetailSetId(null);
      showToast(`${shopObj.name} 아트북이 시작되었습니다!`);
    } else {
      showToast('샵 정보가 수정되었습니다.');
    }
  };

  const requestDeleteShop = (shop) => {
    setConfirmState({
      open: true,
      title: '샵 삭제',
      message: `"${shop.name}"의 모든 이달의 아트와 매출 기록이 함께 삭제됩니다. 계속할까요?`,
      onConfirm: async () => {
        const setsToDel = allSets.filter((s) => s.shopId === shop.id);
        const salesToDel = allSales.filter((sl) => sl.shopId === shop.id);
        for (const s of setsToDel) await dbDelete(STORE_SETS, s.id);
        for (const sl of salesToDel) await dbDelete(STORE_SALES, sl.id);
        await dbDelete(STORE_SHOPS, shop.id);
        if (activeShopId === shop.id) {
          setActiveShopId(null);
          setDetailSetId(null);
        }
        setConfirmState({ open: false, title: '', message: '', onConfirm: null });
        await loadAll();
        showToast('샵이 삭제되었습니다.');
      },
    });
  };

  // ============================================================================
  // Handlers: Art Sets & Individual Designs
  // ============================================================================

  const openAddSetForm = (presetImage = '') => {
    setEditingSet(null);
    setSetForm({
      month: getCurrentYearMonth(),
      title: '',
      price: '',
      memo: '',
      image: presetImage,
      designs: [],
    });
    setIsSetFormOpen(true);
  };

  const openEditSetForm = (item) => {
    setEditingSet(item);
    setSetForm({
      month: item.month || getCurrentYearMonth(),
      title: item.title || '',
      price: String(item.price || ''),
      memo: item.memo || '',
      image: item.image || '',
      designs: Array.isArray(item.designs) ? item.designs : [],
    });
    setIsSetFormOpen(true);
  };

  const handleSaveSet = async (e) => {
    e.preventDefault();
    if (!setForm.title.trim()) {
      showToast('아트명을 입력해주세요.', 'error');
      return;
    }
    const newSet = {
      id: editingSet ? editingSet.id : generateId('set'),
      shopId: activeShopId,
      month: setForm.month || getCurrentYearMonth(),
      title: setForm.title.trim(),
      price: Number(setForm.price) || 0,
      memo: setForm.memo.trim(),
      image: setForm.image || '',
      designs: setForm.designs || [],
      favorite: editingSet?.favorite === true,
      createdAt: editingSet ? editingSet.createdAt : new Date().toISOString(),
    };
    await dbPut(STORE_SETS, newSet);
    setIsSetFormOpen(false);
    await loadAll();
    showToast(editingSet ? '아트가 수정되었습니다.' : '새 이달의 아트가 저장되었습니다.');
  };

  const addInlineDesign = () => {
    const nextNum = setForm.designs.length + 1;
    setSetForm((current) => ({
      ...current,
      designs: [
        ...current.designs,
        {
          id: generateId('d'),
          name: `${nextNum}번 아트`,
          gels: '',
          parts: '',
          extraPrice: 0,
          photo: '',
        },
      ],
    }));
  };

  const updateInlineDesign = (id, field, value) => {
    setSetForm((current) => ({
      ...current,
      designs: current.designs.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const removeInlineDesign = (id) => {
    setSetForm((current) => ({
      ...current,
      designs: current.designs.filter((item) => item.id !== id),
    }));
  };

  const toggleSetFavorite = async (setId) => {
    const target = allSets.find((item) => item.id === setId);
    if (!target) return;
    const nextFavorite = !target.favorite;
    await dbPut(STORE_SETS, { ...target, favorite: nextFavorite });
    await loadAll();
    showToast(nextFavorite ? '즐겨찾기에 추가했습니다.' : '즐겨찾기에서 해제했습니다.');
  };

  const requestRemoveFavorite = (item) => {
    setConfirmState({
      open: true,
      title: '즐겨찾기 해제',
      message: `"${item.title}"을(를) 즐겨찾기에서 해제할까요? 아트 내용과 판매 기록은 그대로 보존됩니다.`,
      onConfirm: async () => {
        await dbPut(STORE_SETS, { ...item, favorite: false });
        setConfirmState({ open: false, title: '', message: '', onConfirm: null });
        await loadAll();
        showToast('즐겨찾기에서 해제했습니다. 아트 내용은 보존되었습니다.');
      },
    });
  };

  const canReorderSets = (activeTab === 'designs' || activeTab === 'favorites')
    ? selectedMonth === 'ALL' && !searchQuery.trim()
    : false;

  reorderCommitRef.current = async (visibleOrder: string[]) => {
    const originalFullOrder = shopSets.map((item) => item.id);
    const visibleIds = new Set(filteredSets.map((item) => item.id));
    let visibleIndex = 0;
    const nextFullOrder = originalFullOrder.map((id) =>
      visibleIds.has(id) ? visibleOrder[visibleIndex++] : id,
    );
    if (nextFullOrder.every((id, index) => id === originalFullOrder[index])) return;
    const reorderedSets = nextFullOrder
      .map((id, index) => {
        const item = allSets.find((set) => set.id === id);
        return item ? { ...item, sortOrder: index } : null;
      })
      .filter(Boolean);
    try {
      await dbPutMany(STORE_SETS, reorderedSets);
      setAllSets((current) => {
        const replacements = new Map(reorderedSets.map((item) => [item.id, item]));
        return current
          .map((item) => replacements.get(item.id) || item)
          .sort(
            (a, b) =>
              (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
              (b.month || '').localeCompare(a.month || '') ||
              (b.createdAt || '').localeCompare(a.createdAt || ''),
          );
      });
      showToast('아트 순서를 변경했습니다.');
    } catch (error) {
      console.error(error);
      await loadAll();
      showToast('아트 순서 저장에 실패했습니다. 원래 순서로 복원합니다.', 'error');
      reorderControllerRef.current?.sync(filteredSets.map((item) => item.id));
    }
  };

  useLayoutEffect(() => {
    const list = artListRef.current;
    if (!list || !canReorderSets || filteredSets.length < 2) return;
    const wrapper = list.firstElementChild as HTMLElement | null;
    if (!wrapper) return;
    const rowHeight = wrapper.getBoundingClientRect().height;
    const gap = Number.parseFloat(getComputedStyle(list).rowGap || '0') || 0;
    list.classList.add('jm-reorder');
    const controller = mountReorder(list, {
      ids: filteredSets.map((item) => item.id),
      rowHeight,
      gap,
      overlap: 0.3,
      hysteresis: 8,
      stiffness: 380,
      damping: 32,
      mass: 0.8,
      dragScale: 1.025,
      scroller: document.scrollingElement as Element,
      handleSelector: '[data-motion-handle]',
      allowLongPress: true,
      longPressDelay: 350,
      longPressSelector: '[data-motion-item]',
      onCommit: (ids) => void reorderCommitRef.current(ids),
    });
    reorderControllerRef.current = controller;
    return () => {
      controller.destroy();
      reorderControllerRef.current = null;
      list.classList.remove('jm-reorder');
    };
  }, [
    activeShopId,
    activeTab,
    canReorderSets,
    filteredSets.length,
  ]);

  useLayoutEffect(() => {
    if (!reorderControllerRef.current) return;
    reorderControllerRef.current.sync(filteredSets.map((item) => item.id));
  }, [filteredSets]);

  const requestDeleteSet = (item) => {
    setConfirmState({
      open: true,
      title: '아트 삭제',
      message: `"${item.title}"와 관련 매출 기록이 함께 삭제됩니다.`,
      onConfirm: async () => {
        const relatedSales = shopSales.filter((sl) => sl.setId === item.id);
        for (const sl of relatedSales) await dbDelete(STORE_SALES, sl.id);
        await dbDelete(STORE_SETS, item.id);
        if (detailSetId === item.id) setDetailSetId(null);
        setConfirmState({ open: false, title: '', message: '', onConfirm: null });
        await loadAll();
        showToast('아트가 삭제되었습니다.');
      },
    });
  };

  const openAddDesign = () => {
    setEditingDesignId(null);
    const nextNum = (activeDetailSet?.designs?.length || 0) + 1;
    setDesignForm({
      name: `${nextNum}번 아트`,
      gels: '',
      parts: '',
      extraPrice: '',
      photo: '',
    });
    setIsDesignModalOpen(true);
  };

  const openEditDesign = (d) => {
    setEditingDesignId(d.id);
    setDesignForm({
      name: d.name || '',
      gels: d.gels || '',
      parts: d.parts || '',
      extraPrice: d.extraPrice ? String(d.extraPrice) : '',
      photo: d.photo || '',
    });
    setIsDesignModalOpen(true);
  };

  const handleSaveDesign = async (e) => {
    e.preventDefault();
    if (!activeDetailSet) return;
    const designObj = {
      id: editingDesignId || generateId('d'),
      name: designForm.name.trim() || '개별 아트',
      gels: designForm.gels.trim(),
      parts: designForm.parts.trim(),
      extraPrice: Number(designForm.extraPrice) || 0,
      photo: designForm.photo || '',
    };
    const existing = Array.isArray(activeDetailSet.designs) ? activeDetailSet.designs : [];
    const updatedDesigns = editingDesignId
      ? existing.map((d) => (d.id === editingDesignId ? designObj : d))
      : [...existing, designObj];
    await dbPut(STORE_SETS, { ...activeDetailSet, designs: updatedDesigns });
    setIsDesignModalOpen(false);
    await loadAll();
    showToast(editingDesignId ? '아트 정보가 수정되었습니다.' : '개별 아트가 추가되었습니다.');
  };

  const handleDeleteDesign = async (designId) => {
    if (!activeDetailSet) return;
    const updatedDesigns = (activeDetailSet.designs || []).filter((d) => d.id !== designId);
    await dbPut(STORE_SETS, { ...activeDetailSet, designs: updatedDesigns });
    await loadAll();
    showToast('개별 아트가 삭제되었습니다.');
  };

  // ============================================================================
  // Handlers: Sales
  // ============================================================================

  const openSaleModal = (preSetId = '') => {
    const targetId = preSetId || shopSets[0]?.id || '';
    const targetSet = shopSets.find((s) => s.id === targetId);
    setSaleForm({
      setId: targetId,
      date: getTodayDate(),
      amount: targetSet ? String(targetSet.price || '') : '',
      payment: '카드',
      memo: '',
    });
    setIsSaleModalOpen(true);
  };

  const handleSaveSale = async (e) => {
    e.preventDefault();
    if (!saleForm.setId) {
      showToast('판매한 아트를 선택해주세요.', 'error');
      return;
    }
    const saleObj = {
      id: generateId('sale'),
      shopId: activeShopId,
      setId: saleForm.setId,
      date: saleForm.date || getTodayDate(),
      amount: Number(saleForm.amount) || 0,
      payment: saleForm.payment,
      memo: saleForm.memo.trim(),
    };
    await dbPut(STORE_SALES, saleObj);
    setIsSaleModalOpen(false);
    await loadAll();
    showToast('매출이 기록되었습니다.');
  };

  const handleDeleteSale = async (saleId) => {
    await dbDelete(STORE_SALES, saleId);
    await loadAll();
    showToast('매출 기록이 삭제되었습니다.');
  };

  // ============================================================================
  // Handlers: Shop-Specific ZIP Backup & Restore
  // ============================================================================

  const handleExportShopZip = async () => {
    if (!activeShop) return;
    try {
      setIsBackupWorking(true);
      const zip = new JSZip();
      const imgFolder = zip.folder('images');

      const exportSets = shopSets.map((s) => {
        const copy = { ...s };
        if (copy.image && copy.image.startsWith('data:')) {
          const blob = dataURLtoBlob(copy.image);
          if (blob) {
            const ext = blob.type.includes('svg')
              ? 'svg'
              : blob.type.includes('png')
              ? 'png'
              : 'jpg';
            const filename = `set_${s.id}.${ext}`;
            imgFolder.file(filename, blob);
            copy.imageFile = filename;
            delete copy.image;
          }
        }
        if (Array.isArray(copy.designs)) {
          copy.designs = copy.designs.map((d) => {
            const dc = { ...d };
            if (dc.photo && dc.photo.startsWith('data:')) {
              const blob = dataURLtoBlob(dc.photo);
              if (blob) {
                const filename = `design_${d.id}.jpg`;
                imgFolder.file(filename, blob);
                dc.photoFile = filename;
                delete dc.photo;
              }
            }
            return dc;
          });
        }
        return copy;
      });

      zip.file(
        'shop.json',
        JSON.stringify(
          {
            app: '네일 아트북',
            version: 2,
            exportedAt: new Date().toISOString(),
            shop: activeShop,
          },
          null,
          2
        )
      );
      zip.file('sets.json', JSON.stringify(exportSets, null, 2));
      zip.file('sales.json', JSON.stringify(shopSales, null, 2));
      const manifestFiles = {};
      for (const entry of Object.values(zip.files) as JSZip.JSZipObject[]) {
        if (!entry.dir && entry.name !== 'backup.manifest.json') {
          manifestFiles[entry.name] = await sha256Hex(await entry.async('uint8array'));
        }
      }
      zip.file(
        'backup.manifest.json',
        JSON.stringify(
          {
            schemaVersion: 1,
            algorithm: 'SHA-256',
            createdAt: new Date().toISOString(),
            files: manifestFiles,
          },
          null,
          2,
        ),
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = sanitizeFileName(activeShop.name);
      a.download = `${safeName}_네일아트북_백업_${getTodayDate().replace(/-/g, '')}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('ZIP 백업 파일이 다운로드되었습니다.');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'ZIP 백업 생성에 실패했습니다.', 'error');
    } finally {
      setIsBackupWorking(false);
    }
  };

  const handleImportShopZip = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeShopId) return;
    e.target.value = '';

    try {
      setIsBackupWorking(true);
      const zip = await JSZip.loadAsync(file);
      const integrity = await validateBackupZip(zip);
      if (integrity.legacy) {
        showToast('이전 형식 백업입니다. 무결성 검증 정보가 없어 내용을 검사한 후 복원합니다.', 'error');
      }

      const setsFile = zip.file('sets.json');
      const salesFile = zip.file('sales.json');
      if (!setsFile || !salesFile) {
        throw new Error('올바른 백업 파일이 아닙니다 (sets.json, sales.json 누락).');
      }

      const rawSets = JSON.parse(await setsFile.async('string'));
      const rawSales = JSON.parse(await salesFile.async('string'));

      // Clear only current shop's sets & sales
      for (const s of shopSets) await dbDelete(STORE_SETS, s.id);
      for (const sl of shopSales) await dbDelete(STORE_SALES, sl.id);

      const imgFolder = zip.folder('images');
      for (const s of rawSets) {
        const item = { ...s, shopId: activeShopId };
        if (item.imageFile && imgFolder) {
          const entry = imgFolder.file(item.imageFile);
          if (entry) item.image = await blobToDataURL(await entry.async('blob'));
          delete item.imageFile;
        }
        if (Array.isArray(item.designs)) {
          const restoredDesigns = [];
          for (const d of item.designs) {
            const dc = { ...d };
            if (dc.photoFile && imgFolder) {
              const entry = imgFolder.file(dc.photoFile);
              if (entry) dc.photo = await blobToDataURL(await entry.async('blob'));
              delete dc.photoFile;
            }
            restoredDesigns.push(dc);
          }
          item.designs = restoredDesigns;
        }
        await dbPut(STORE_SETS, item);
      }

      for (const sl of rawSales) {
        await dbPut(STORE_SALES, { ...sl, shopId: activeShopId });
      }

      await loadAll();
      showToast(
        integrity.verified
          ? '무결성 검증을 통과한 ZIP 백업을 현재 샵에 복원했습니다!'
          : '이전 형식 ZIP 백업을 현재 샵에 복원했습니다.',
      );
    } catch (err) {
      console.error(err);
      showToast(err.message || 'ZIP 복원에 실패했습니다.', 'error');
    } finally {
      setIsBackupWorking(false);
    }
  };

  const handleRestoreShopZipFromHub = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setIsBackupWorking(true);
      const zip = await JSZip.loadAsync(file);
      const integrity = await validateBackupZip(zip);
      if (integrity.legacy) {
        showToast('이전 형식 백업입니다. 무결성 검증 정보가 없어 내용을 검사한 후 복원합니다.', 'error');
      }
      const shopFile = zip.file('shop.json');
      const setsFile = zip.file('sets.json');
      const salesFile = zip.file('sales.json');
      if (!shopFile || !setsFile || !salesFile) {
        throw new Error(
          '올바른 백업 파일이 아닙니다 (shop.json, sets.json, sales.json 누락).',
        );
      }

      const shopPackage = JSON.parse(await shopFile.async('string'));
      const restoredShop = shopPackage.shop;
      const rawSets = JSON.parse(await setsFile.async('string'));
      const rawSales = JSON.parse(await salesFile.async('string'));
      if (!restoredShop?.id || !restoredShop?.name) {
        throw new Error('백업 파일의 샵 정보가 올바르지 않습니다.');
      }
      if (!Array.isArray(rawSets) || !Array.isArray(rawSales)) {
        throw new Error('백업 파일의 아트 또는 매출 데이터가 올바르지 않습니다.');
      }

      const existingSets = allSets.filter((item) => item.shopId === restoredShop.id);
      const existingSales = allSales.filter((item) => item.shopId === restoredShop.id);
      for (const item of existingSets) await dbDelete(STORE_SETS, item.id);
      for (const item of existingSales) await dbDelete(STORE_SALES, item.id);
      await dbPut(STORE_SHOPS, restoredShop);

      const imgFolder = zip.folder('images');
      for (const rawSet of rawSets) {
        const item = { ...rawSet, shopId: restoredShop.id };
        if (item.imageFile && imgFolder) {
          const entry = imgFolder.file(item.imageFile);
          if (entry) item.image = await blobToDataURL(await entry.async('blob'));
          delete item.imageFile;
        }
        if (Array.isArray(item.designs)) {
          item.designs = await Promise.all(
            item.designs.map(async (rawDesign) => {
              const design = { ...rawDesign };
              if (design.photoFile && imgFolder) {
                const entry = imgFolder.file(design.photoFile);
                if (entry) design.photo = await blobToDataURL(await entry.async('blob'));
                delete design.photoFile;
              }
              return design;
            }),
          );
        }
        await dbPut(STORE_SETS, item);
      }

      for (const rawSale of rawSales) {
        await dbPut(STORE_SALES, { ...rawSale, shopId: restoredShop.id });
      }

      await loadAll();
      showToast(
        integrity.verified
          ? `${restoredShop.name} 무결성 검증 완료 백업을 복원했습니다.`
          : `${restoredShop.name} 이전 형식 백업 데이터를 복원했습니다.`,
      );
    } catch (err) {
      console.error(err);
      showToast(err.message || 'ZIP 복원에 실패했습니다.', 'error');
    } finally {
      setIsBackupWorking(false);
    }
  };

  const requestClearCurrentShopData = () => {
    if (!activeShop) return;
    setConfirmState({
      open: true,
      title: '현재 샵 데이터 비우기',
      message: `"${activeShop.name}"의 모든 아트와 매출 기록을 비웁니다. 샵 정보는 유지됩니다.`,
      onConfirm: async () => {
        for (const s of shopSets) await dbDelete(STORE_SETS, s.id);
        for (const sl of shopSales) await dbDelete(STORE_SALES, sl.id);
        setDetailSetId(null);
        setConfirmState({ open: false, title: '', message: '', onConfirm: null });
        await loadAll();
        showToast('현재 샵 데이터를 모두 비웠습니다.');
      },
    });
  };

  // File pickers for crop modal
  const handleAlbumPick = (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropModal({
        open: true,
        mode: 'album',
        initialImage: reader.result,
        target,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Loading Screen
  if (isLoading) {
    return (
      <div className="beauty min-h-screen bg-[#FAF7F5] flex items-center justify-center" data-theme="rose">
        <div className="flex flex-col items-center gap-3 text-stone-500">
          <Sparkles className="w-8 h-8 text-rose-400 animate-pulse" />
          <p className="text-sm font-medium">네일 아트북을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 1: MULTI-SHOP HUB (or immediate Onboarding if 0 shops exist)
  // ============================================================================
  if (!activeShop) {
    return (
      <div
        className="beauty min-h-screen bg-stone-200/70 flex justify-center"
        data-theme="rose"
        {...editObject({ id: 'app.shell', kind: 'panel' })}
      >
        <div className="app-safe-shell w-full max-w-[480px] min-h-screen bg-[#FAF7F5] text-stone-800 shadow-2xl flex flex-col justify-between p-5">
          {/* Toast */}
          {toast && (
            <div className="app-safe-toast fixed left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-32px)] max-w-[440px]">
              <div
                className={`px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-medium ${
                  toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-stone-900 text-white'
                }`}
              >
                {toast.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-rose-300" />
                )}
                <span>{toast.message}</span>
              </div>
            </div>
          )}

          <div>
            {/* Header */}
            <div className="pt-6 pb-6 flex flex-col items-center text-center">
              <img
                src={`${import.meta.env.BASE_URL}assets/branding/nail-artbook-icon-v2.svg`}
                alt="네일 아트북"
                className="w-[84px] h-[84px] rounded-[24px] shadow-md"
              />
              <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 mt-3">
                네일 아트북
              </h1>
              <p className="text-xs text-stone-500 mt-1">관리할 샵을 선택하거나 추가하세요</p>
            </div>

            {shops.length === 0 ? (
              /* Empty State -> Immediate Shop Onboarding Form */
              <form
                onSubmit={handleSaveShop}
                className="mt-4 bg-white rounded-3xl p-5 shadow-sm border border-stone-200/70 flex flex-col gap-4"
              >
                <div className="flex items-center gap-2 text-rose-500">
                  <Store className="w-5 h-5" />
                  <h2 className="text-base font-bold text-stone-900">첫 번째 샵 등록하기</h2>
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1.5">
                    샵 이름 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="예: 네일회관"
                    value={shopForm.name}
                    onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                    className="w-full px-3.5 py-3 rounded-xl bg-[#FAF7F5] border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1.5">
                    원장님 성함 / 한 줄 메모{' '}
                    <span className="text-stone-400 font-normal">(선택)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="예: 꼼꼼한 1:1 케어 & 이달의 아트"
                    value={shopForm.memo}
                    onChange={(e) => setShopForm({ ...shopForm, memo: e.target.value })}
                    className="w-full px-3.5 py-3 rounded-xl bg-[#FAF7F5] border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1.5">
                    인스타그램 ID <span className="text-stone-400 font-normal">(선택)</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-sm">
                      @
                    </span>
                    <input
                      type="text"
                      placeholder="nail_studio"
                      value={shopForm.instagram}
                      onChange={(e) => setShopForm({ ...shopForm, instagram: e.target.value })}
                      className="w-full pl-8 pr-3.5 py-3 rounded-xl bg-[#FAF7F5] border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full mt-1 py-3.5 rounded-2xl bg-stone-900 text-white text-sm font-bold shadow-sm active:scale-[0.98] transition"
                >
                  우리 샵 아트북 시작하기
                </button>
              </form>
            ) : (
              /* Shop Card List */
              <div className="flex flex-col gap-3.5 mt-2">
                {shops.map((shop) => {
                  const sum = shopSummaries[shop.id] || {
                    setCount: 0,
                    designCount: 0,
                    totalRevenue: 0,
                  };
                  return (
                    <div
                      key={shop.id}
                      onClick={() => {
                        setActiveShopId(shop.id);
                        setActiveTab('designs');
                        setDetailSetId(null);
                      }}
                      className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/70 active:scale-[0.99] transition cursor-pointer"
                      {...repeatEditObject({
                        id: `shop.card.${shop.id}`,
                        kind: 'shop-card',
                        repeatKey: 'shop.card',
                        repeatLabel: '샵 선택 카드 템플릿',
                        groupRoot: true,
                      })}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0"
                              {...editIcon(
                                `shop.card.${shop.id}.store-icon`,
                                'store',
                                'shop.card.store-icon',
                              )}
                            >
                              <Store className="w-4 h-4" />
                            </div>
                            <h2 className="text-base font-extrabold text-stone-900 truncate">
                              <span
                                {...repeatEditObject({
                                  id: `shop.card.${shop.id}.name`,
                                  kind: 'text',
                                  repeatKey: 'shop.card.name',
                                })}
                              >
                                {shop.name}
                              </span>
                            </h2>
                          </div>
                          {shop.memo && (
                            <p
                              className="text-xs text-stone-500 mt-2 line-clamp-1"
                              {...repeatEditObject({
                                id: `shop.card.${shop.id}.memo`,
                                kind: 'text',
                                repeatKey: 'shop.card.memo',
                              })}
                            >
                              {shop.memo}
                            </p>
                          )}
                          {shop.instagram && (
                            <p
                              className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1"
                              {...repeatEditObject({
                                id: `shop.card.${shop.id}.instagram`,
                                kind: 'text',
                                repeatKey: 'shop.card.instagram',
                              })}
                            >
                              <span
                                {...editIcon(
                                  `shop.card.${shop.id}.instagram-icon`,
                                  'instagram',
                                  'shop.card.instagram-icon',
                                )}
                              >
                                <Instagram className="w-3 h-3" />
                              </span>
                              @{shop.instagram}
                            </p>
                          )}
                        </div>
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => openEditShop(shop)}
                            className="p-2 rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                            aria-label="샵 수정"
                          >
                            <span
                              {...editIcon(
                                `shop.card.${shop.id}.edit-icon`,
                                'edit',
                                'shop.card.edit-icon',
                              )}
                            >
                              <Edit3 className="w-4 h-4" />
                            </span>
                          </button>
                          <button
                            onClick={() => requestDeleteShop(shop)}
                            className="p-2 rounded-full text-stone-400 hover:bg-rose-50 hover:text-rose-500"
                            aria-label="샵 삭제"
                          >
                            <span
                              className="bg-[#fffaf8] text-white"
                              {...editIcon(
                                `shop.card.${shop.id}.delete-icon`,
                                'trash',
                                'shop.card.delete-icon',
                              )}
                            >
                              <Trash2 className="w-4 h-4" />
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100 grid grid-cols-3 gap-2 text-center">
                        <div className="bg-[#FAF7F5] rounded-xl py-2">
                          <p
                            className="text-sm font-extrabold text-stone-900"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.sets-value`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-value',
                            })}
                          >
                            {sum.setCount}개
                          </p>
                          <p
                            className="text-[10px] text-stone-500"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.sets-label`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-label',
                            })}
                          >
                            이달 아트
                          </p>
                        </div>
                        <div className="bg-[#FAF7F5] rounded-xl py-2">
                          <p
                            className="text-sm font-extrabold text-stone-900"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.designs-value`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-value',
                            })}
                          >
                            {sum.designCount}개
                          </p>
                          <p
                            className="text-[10px] text-stone-500"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.designs-label`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-label',
                            })}
                          >
                            개별 아트
                          </p>
                        </div>
                        <div className="bg-rose-50/70 rounded-xl py-2">
                          <p
                            className="text-sm font-extrabold text-rose-500"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.revenue-value`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-accent',
                            })}
                          >
                            {formatKRW(sum.totalRevenue)}
                          </p>
                          <p
                            className="text-[10px] text-rose-400"
                            {...repeatEditObject({
                              id: `shop.card.${shop.id}.revenue-label`,
                              kind: 'text',
                              repeatKey: 'shop.card.metric-accent-label',
                            })}
                          >
                            누적 매출
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-end text-xs font-semibold text-stone-500">
                        <span
                          {...repeatEditObject({
                            id: `shop.card.${shop.id}.enter-label`,
                            kind: 'text',
                            repeatKey: 'shop.card.enter-label',
                          })}
                        >
                          입장하기
                        </span>
                        <span
                          {...editIcon(
                            `shop.card.${shop.id}.enter-icon`,
                            'chevron',
                            'shop.card.enter-icon',
                          )}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  );
                })}

                <button
                  onClick={openAddShop}
                  className="w-full py-3.5 rounded-2xl border-2 border-dashed border-stone-300 text-stone-500 text-sm font-semibold flex items-center justify-center gap-1.5 hover:border-rose-300 hover:text-rose-500 transition mt-1"
                >
                  <Plus className="w-4 h-4" />새 샵 추가하기
                </button>
                <button
                  onClick={() => zipInputRef.current?.click()}
                  disabled={isBackupWorking}
                  className="w-full py-3.5 rounded-2xl bg-white border border-stone-200 text-stone-600 text-sm font-semibold flex items-center justify-center gap-1.5 hover:border-rose-300 hover:text-rose-500 transition disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  {isBackupWorking ? '복원 중...' : '백업 데이터 복원하기'}
                </button>
                <input
                  ref={zipInputRef}
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={handleRestoreShopZipFromHub}
                />
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-stone-400 pt-8 pb-2">
            Powered by JUNIAD App Studio
          </p>
        </div>

        {/* Shop Add/Edit Modal */}
        {isShopModalOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            {...editObject({ id: 'shop.modal', kind: 'popup' })}
          >
            <div className="w-full max-w-[480px] bg-[#FAF7F5] rounded-t-3xl overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-white border-b border-stone-200/70 flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900">
                  {editingShop ? '샵 정보 수정' : '새 샵 추가'}
                </h2>
                <button
                  onClick={() => setIsShopModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <form onSubmit={handleSaveShop} className="p-5 flex flex-col gap-3.5">
                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">샵 이름 *</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 블룸네일 2호점"
                    value={shopForm.name}
                    onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">
                    원장님 성함 / 한 줄 메모 (선택)
                  </label>
                  <input
                    type="text"
                    placeholder="예: 이달의 아트 전문"
                    value={shopForm.memo}
                    onChange={(e) => setShopForm({ ...shopForm, memo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">
                    인스타그램 ID (선택)
                  </label>
                  <input
                    type="text"
                    placeholder="@ 제외하고 입력"
                    value={shopForm.instagram}
                    onChange={(e) => setShopForm({ ...shopForm, instagram: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-stone-900 text-white font-bold text-sm mt-1 active:scale-[0.98] transition"
                >
                  {editingShop ? '수정 저장' : '샵 추가하기'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Confirm Modal */}
        {confirmState.open && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-5">
            <div className="w-full max-w-[340px] bg-white rounded-3xl p-5 shadow-2xl">
              <h3 className="text-base font-bold text-stone-900">{confirmState.title}</h3>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">{confirmState.message}</p>
              <div className="flex gap-2.5 mt-5">
                <button
                  onClick={() =>
                    setConfirmState({ open: false, title: '', message: '', onConfirm: null })
                  }
                  className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
                >
                  취소
                </button>
                <button
                  onClick={confirmState.onConfirm}
                  className="danger-confirm-button flex-1 py-2.5 rounded-xl bg-rose-500 text-xs font-bold"
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: INSIDE A SHOP
  // ============================================================================
  return (
    <div
      className="beauty min-h-screen bg-stone-200/70 flex justify-center"
      data-theme="rose"
      {...editObject({ id: 'app.shell', kind: 'panel' })}
    >
      <div className="w-full max-w-[480px] min-h-screen bg-[#FAF7F5] text-stone-800 shadow-2xl relative flex flex-col">
        {/* Toast */}
        {toast && (
          <div className="app-safe-toast fixed left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-32px)] max-w-[440px]">
            <div
              className={`px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-medium ${
                toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-stone-900 text-white'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-rose-300" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* Top Header */}
        {!activeDetailSet && (
          <header
            className="app-safe-sticky-header sticky top-0 z-30 bg-[#FAF7F5]/95 backdrop-blur-md border-b border-stone-200/70 px-3 py-3 flex items-center justify-between gap-2"
            {...editObject({ id: 'app.header', kind: 'panel' })}
          >
            <button
              onClick={() => {
                setActiveShopId(null);
                setDetailSetId(null);
              }}
              className="px-2.5 py-1.5 rounded-full bg-white border border-stone-200 text-xs font-semibold text-stone-700 flex items-center gap-0.5 active:scale-95 transition shrink-0"
              {...editObject({ id: 'shop.selector', kind: 'button' })}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span
                {...editObject({
                  id: 'shop.selector.label',
                  kind: 'text',
                  editableText: true,
                })}
              >
                샵 선택
              </span>
            </button>
            <h1
              className="text-sm font-extrabold tracking-tight text-stone-900 truncate flex-1 text-center"
              {...editObject({ id: 'shop.title-display', kind: 'text' })}
            >
              {activeShop.name} · 네일 아트북
            </h1>
            {activeTab === 'designs' ? (
              <button
                onClick={() => openAddSetForm('')}
                {...editObject({ id: 'art.create', kind: 'button' })}
                className="px-2.5 py-1.5 rounded-full bg-stone-900 text-white text-[11px] font-bold flex items-center gap-0.5 shrink-0"
              >
                <span {...editIcon('art.create.icon', 'plus')}>
                  <Plus className="w-3 h-3" />
                </span>
                아트 등록
              </button>
            ) : activeTab === 'favorites' ? (
              <button
                onClick={() => setEditingFavorites((current) => !current)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
                  editingFavorites
                    ? 'b-pink-action border'
                    : 'bg-stone-900 text-white'
                }`}
              >
                {editingFavorites ? '완료' : '편집'}
              </button>
            ) : activeTab === 'analytics' ? (
              <button
                onClick={() => openSaleModal()}
                {...editObject({ id: 'analytics.sale.create', kind: 'button' })}
                className="px-2.5 py-1.5 rounded-full bg-stone-900 text-white text-[11px] font-bold flex items-center gap-0.5 shrink-0"
              >
                <Plus className="w-3 h-3" />
                매출
              </button>
            ) : (
              <div className="w-14 shrink-0" />
            )}
          </header>
        )}

        {/* Main Body */}
        <main className="flex-1 pb-24 motion-screen" key={`${activeTab}-${activeDetailSet?.id || 'list'}`}>
          {activeDetailSet ? (
            /* -------------------- [SET DETAIL VIEW] -------------------- */
            <div
              className="flex flex-col"
              {...editObject({ id: 'art.detail', kind: 'page' })}
            >
              <div className="app-safe-sticky-header sticky top-0 z-30 bg-[#FAF7F5]/95 backdrop-blur-md border-b border-stone-200/70 px-3 py-3 flex items-center justify-between">
                <button
                  onClick={closeArtDetail}
                  className="p-2 rounded-full hover:bg-stone-200/60"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-sm font-bold text-stone-900">아트 상세 정보</span>
                <div className="b-header-actions flex items-center">
                  <button
                    onClick={() => openEditSetForm(activeDetailSet)}
                    className="b-header-edit-button rounded-xl px-3 py-2 flex items-center gap-1.5"
                    aria-label="아트 수정"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>수정</span>
                  </button>
                </div>
              </div>

              <div className="p-4 flex flex-col gap-4">
                <div className="w-full rounded-2xl overflow-hidden bg-stone-200 shadow-sm border border-stone-200/80">
                  {activeDetailSet.image ? (
                    <img
                      src={activeDetailSet.image}
                      style={{
                        viewTransitionName: `art-image-${activeDetailSet.id}`,
                      }}
                      alt={activeDetailSet.title}
                      className="w-full h-auto block object-cover"
                    />
                  ) : (
                    <div className="h-32 flex items-center justify-center text-stone-400 text-xs">
                      등록된 사진이 없습니다
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/60">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[11px] font-semibold">
                      {activeDetailSet.month}
                    </span>
                    <span className="text-xs text-stone-500">
                      누적 {statsBySet[activeDetailSet.id]?.count || 0}건 ·{' '}
                      <strong className="text-stone-900">
                        {formatKRW(statsBySet[activeDetailSet.id]?.revenue || 0)}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-stone-900">
                      {activeDetailSet.title}
                    </h2>
                    <button
                      onClick={() => void toggleSetFavorite(activeDetailSet.id)}
                      className="shrink-0 w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center active:scale-95 transition"
                      aria-label={activeDetailSet.favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          activeDetailSet.favorite
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-stone-400'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xl font-extrabold text-rose-500 mt-1">
                    {formatKRW(activeDetailSet.price)}
                  </p>
                  {activeDetailSet.memo && (
                    <p className="text-xs text-stone-600 mt-2 leading-relaxed flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                      {activeDetailSet.memo}
                    </p>
                  )}

                  <button
                    onClick={() => openSaleModal(activeDetailSet.id)}
                    className="w-full mt-4 py-3 rounded-xl bg-stone-900 text-white text-sm font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    +1 판매 매출 기록하기
                  </button>
                </div>

                {/* Individual Art Designs inside this Set */}
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/60">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-rose-400" />
                      개별 아트 기록 ({activeDetailSet.designs?.length || 0})
                    </h3>
                    <button
                      onClick={openAddDesign}
                      className="text-xs font-bold text-rose-500 flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> 아트 추가
                    </button>
                  </div>

                  {!activeDetailSet.designs || activeDetailSet.designs.length === 0 ? (
                    <p className="text-xs text-stone-400 text-center py-5">
                      이 아트에 들어간 젤 컬러·파츠를 개별 아트별로 기록해보세요.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {activeDetailSet.designs.map((d) => (
                        <div
                          key={d.id}
                          className="p-3 rounded-2xl bg-[#FAF7F5] border border-stone-200/60 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-stone-900">{d.name}</span>
                            <div className="flex items-center gap-1">
                              {d.extraPrice > 0 && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold">
                                  +{formatKRW(d.extraPrice)}
                                </span>
                              )}
                              <button
                                onClick={() => openEditDesign(d)}
                                className="p-1 text-stone-400 hover:text-stone-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteDesign(d.id)}
                                className="p-1 text-stone-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {d.photo && (
                            <img
                              src={d.photo}
                              alt={d.name}
                              className="w-full h-24 object-cover rounded-xl border border-stone-200"
                            />
                          )}
                          <div className="text-xs text-stone-700 flex items-start gap-1.5">
                            <Palette className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                            <span>{d.gels || '젤 정보 미입력'}</span>
                          </div>
                          <div className="text-xs text-stone-700 flex items-start gap-1.5">
                            <Gem className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                            <span>{d.parts || '파츠 정보 미입력'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sales history for this set */}
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/60">
                  <h3 className="text-sm font-bold text-stone-900 mb-2">이 아트의 판매 이력</h3>
                  {shopSales.filter((sl) => sl.setId === activeDetailSet.id).length === 0 ? (
                    <p className="text-xs text-stone-400 text-center py-4">
                      아직 판매 기록이 없습니다.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {shopSales
                        .filter((sl) => sl.setId === activeDetailSet.id)
                        .map((sl) => (
                          <div key={sl.id} className="py-2.5 flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-stone-800">
                                  {sl.date}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">
                                  {sl.payment}
                                </span>
                              </div>
                              {sl.memo && (
                                <p className="text-xs text-stone-500 mt-0.5">{sl.memo}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-stone-900">
                                {formatKRW(sl.amount)}
                              </span>
                              <button
                                onClick={() => handleDeleteSale(sl.id)}
                                className="p-1 text-stone-300 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => requestDeleteSet(activeDetailSet)}
                  className="b-detail-delete-button w-full py-3.5 rounded-2xl border flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  이 아트 삭제하기
                </button>
              </div>
            </div>
          ) : activeTab === 'designs' || activeTab === 'favorites' ? (
            /* -------------------- [TAB: 목록] -------------------- */
            <div
              className="p-4 flex flex-col gap-3.5"
              {...editObject({ id: 'art.screen', kind: 'panel' })}
            >
              <div
                className="relative"
                {...editObject({ id: 'art.search', kind: 'input' })}
              >
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="아트명, 젤 컬러, 파츠 검색..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-stone-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </div>

              {activeTab !== 'favorites' && (
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-1"
                  {...editObject({ id: 'art.filters', kind: 'panel' })}
                >
                  {monthOptions.map((m) => (
                    <button
                      key={m}
                      onClick={() => setSelectedMonth(m)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                        selectedMonth === m
                          ? 'bg-stone-900 text-white'
                          : 'bg-white text-stone-600 border border-stone-200/80'
                      }`}
                    >
                      {m === 'ALL' ? '전체 월' : m}
                    </button>
                  ))}
                </div>
              )}

              {filteredSets.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-stone-300 mt-4">
                  {activeTab === 'favorites' ? (
                    <Star className="w-8 h-8 text-rose-300 mx-auto mb-2" />
                  ) : (
                    <Sparkles className="w-8 h-8 text-rose-300 mx-auto mb-2" />
                  )}
                  <p className="text-sm font-semibold text-stone-700">
                    {activeTab === 'favorites'
                      ? '즐겨찾기한 아트가 없어요'
                      : '등록된 이달의 아트가 없어요'}
                  </p>
                  <p className="text-xs text-stone-400 mt-1">
                    {activeTab === 'favorites'
                      ? '아트 카드 또는 상세 화면에서 별을 눌러 추가해보세요.'
                      : '목록의 + 버튼으로 첫 아트를 추가해보세요.'}
                  </p>
                </div>
              ) : (
                <div
                  ref={artListRef}
                  className={`flex flex-col ${activeTab === 'favorites' ? 'gap-2.5' : 'gap-3.5'}`}
                >
                  {filteredSets.map((item) => (
                    <div
                      key={item.id}
                      data-motion-id={item.id}
                      data-motion-item={canReorderSets ? 'true' : undefined}
                      className="art-motion-row"
                    >
                      <div
                        data-art-card-id={item.id}
                        onClick={() => openArtDetail(item.id)}
                        className={`art-motion-card bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/70 active:scale-[0.99] transition cursor-pointer relative ${
                          activeTab === 'favorites' ? 'flex min-h-[68px]' : ''
                        }`}
                        {...repeatEditObject({
                          id: `art.card.${item.id}`,
                          kind: 'art-card',
                          repeatKey: 'art.card',
                          repeatLabel: '아트 카드 템플릿',
                          groupRoot: true,
                        })}
                      >
                        {activeTab === 'favorites' && (
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              if (editingFavorites) requestRemoveFavorite(item);
                            }}
                            className={`w-8 shrink-0 self-stretch flex items-center justify-center border-r ${
                              editingFavorites
                                ? 'b-pink-action'
                                : 'border-stone-100 bg-white text-amber-400'
                            }`}
                            aria-label={editingFavorites ? '즐겨찾기 해제' : '즐겨찾기'}
                          >
                            {editingFavorites ? (
                              <Trash2 className="w-4 h-4" />
                            ) : (
                              <Star className="w-4 h-4 fill-amber-400" />
                            )}
                          </button>
                        )}
                        <div
                          className={`bg-stone-100 relative overflow-hidden ${
                            activeTab === 'favorites' ? 'w-[130px] shrink-0' : 'w-full'
                          }`}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              draggable={false}
                              onContextMenu={(event) => event.preventDefault()}
                              style={{
                                viewTransitionName: `art-image-${item.id}`,
                              }}
                              className={`w-full object-cover block ${
                                activeTab === 'favorites' ? 'h-full min-h-[68px]' : 'h-32'
                              }`}
                            />
                          ) : (
                            <div
                              className={`flex items-center justify-center text-stone-400 text-xs ${
                                activeTab === 'favorites' ? 'h-full min-h-[68px]' : 'h-32'
                              }`}
                            >
                              사진 없음
                            </div>
                          )}
                          {activeTab !== 'favorites' && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-stone-800 text-[11px] font-bold shadow-sm">
                              {item.month}
                            </span>
                          )}
                          {activeTab !== 'favorites' && (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                void toggleSetFavorite(item.id);
                              }}
                              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm active:scale-95 transition"
                              aria-label={item.favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  item.favorite
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-stone-400'
                                }`}
                              />
                            </button>
                          )}
                        </div>
                        <div
                          className={`flex items-center justify-between gap-2 ${
                            activeTab === 'favorites'
                              ? 'min-w-0 flex-1 px-3 py-2.5'
                              : 'p-3.5'
                          }`}
                        >
                          <div className="min-w-0">
                            {activeTab === 'favorites' && (
                              <span className="text-[10px] font-semibold text-stone-400">
                                {item.month}
                              </span>
                            )}
                            <h3
                              className="text-sm font-bold text-stone-900 truncate"
                              {...repeatEditObject({
                                id: `art.card.${item.id}.title-display`,
                                kind: 'text',
                                repeatKey: 'art.card.title',
                                repeatLabel: '아트 카드 제목',
                              })}
                            >
                              {item.title}
                            </h3>
                            {activeTab !== 'favorites' && (
                              <p className="text-xs text-stone-500 mt-0.5">
                                개별 아트 {item.designs?.length || 0}개 기록됨
                              </p>
                            )}
                          </div>
                          <span
                            className={`font-extrabold text-rose-500 shrink-0 ${
                              activeTab === 'favorites' ? 'text-xs' : 'text-sm'
                            }`}
                          >
                            {formatKRW(item.price)}
                          </span>
                        </div>
                      </div>
                    </div>
                    ))}
                </div>
              )}

            </div>
          ) : activeTab === 'analytics' ? (
            /* -------------------- [TAB: 매출/랭킹] -------------------- */
            <div
              className="p-4 flex flex-col gap-4"
              {...editObject({ id: 'analytics.screen', kind: 'panel' })}
            >
              <div
                className="grid grid-cols-2 gap-3"
                {...editObject({ id: 'analytics.summary', kind: 'panel' })}
              >
                <div className="bg-white rounded-2xl p-3.5 border border-stone-200/70 shadow-sm">
                  <span className="text-[11px] font-medium text-stone-500">이번 달 매출</span>
                  <p className="text-lg font-extrabold text-stone-900 mt-1">
                    {formatKRW(analyticsData.thisMonthRevenue)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-stone-200/70 shadow-sm">
                  <span className="text-[11px] font-medium text-stone-500">누적 총 매출</span>
                  <p className="text-lg font-extrabold text-rose-500 mt-1">
                    {formatKRW(analyticsData.totalRevenue)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-stone-200/70 shadow-sm">
                  <span className="text-[11px] font-medium text-stone-500">총 판매 건수</span>
                  <p className="text-lg font-extrabold text-stone-900 mt-1">
                    {analyticsData.totalCount}건
                  </p>
                </div>
                <div className="bg-gradient-to-br from-rose-50 to-amber-50/60 rounded-2xl p-3.5 border border-rose-200/60 shadow-sm">
                  <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <Trophy className="w-3 h-3" /> 1위 효자 아트
                  </span>
                  <p className="text-sm font-bold text-stone-900 mt-1 truncate">
                    {analyticsData.topSet ? analyticsData.topSet.title : '집계 중'}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/70 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-rose-400" />
                    이달의 아트 매출 랭킹
                  </h2>
                  <span className="text-[11px] text-stone-400">매출 순</span>
                </div>

                {analyticsData.rankedSets.length === 0 ? (
                  <p className="text-xs text-stone-400 text-center py-6">등록된 아트가 없습니다.</p>
                ) : (
                  <div className="flex flex-col gap-3.5">
                    {analyticsData.rankedSets.map((item, idx) => {
                      const pct =
                        analyticsData.maxRevenue > 0
                          ? Math.round((item.totalRevenue / analyticsData.maxRevenue) * 100)
                          : 0;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setDetailSetId(item.id)}
                          className="cursor-pointer active:opacity-80 transition"
                        >
                          <div className="flex items-center gap-3 mb-1.5">
                            <span
                              className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-white'
                                  : idx === 1
                                  ? 'bg-stone-300 text-stone-800'
                                  : idx === 2
                                  ? 'bg-amber-700/70 text-white'
                                  : 'bg-stone-100 text-stone-500'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-12 h-8 rounded-lg object-cover shrink-0 border border-stone-200"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-stone-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-stone-500">
                                {item.salesCount}건 판매
                              </p>
                            </div>
                            <span className="text-xs font-extrabold text-stone-900 shrink-0">
                              {formatKRW(item.totalRevenue)}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                idx === 0 ? 'bg-rose-400' : 'bg-stone-700'
                              }`}
                              style={{ width: `${Math.max(item.totalRevenue > 0 ? 6 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/70 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-stone-900">최근 매출 기록</h2>
                  <button
                    onClick={() => openSaleModal()}
                    className="text-xs font-semibold text-rose-500 flex items-center gap-0.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> 추가
                  </button>
                </div>
                {shopSales.length === 0 ? (
                  <p className="text-xs text-stone-400 text-center py-6">
                    아직 기록된 매출이 없습니다.
                  </p>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {shopSales.slice(0, 20).map((sl) => {
                      const art = shopSets.find((s) => s.id === sl.setId);
                      return (
                        <div key={sl.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-stone-900 truncate">
                              {art ? art.title : '삭제된 아트'}
                            </p>
                            <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                              {sl.date} · {sl.payment}
                              {sl.memo ? ` · ${sl.memo}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-extrabold text-stone-900">
                              {formatKRW(sl.amount)}
                            </span>
                            <button
                              onClick={() => handleDeleteSale(sl.id)}
                              className="p-1 text-stone-300 hover:text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* -------------------- [TAB: 설정 / 백업] -------------------- */
            <div
              className="p-4 flex flex-col gap-4"
              {...editObject({ id: 'settings.panel', kind: 'panel' })}
            >
              <div className="bg-white rounded-2xl p-4 border border-stone-200/70 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Database className="w-4 h-4 text-rose-400" />
                  <h2 className="text-sm font-bold text-stone-900">로컬 저장소 현황</h2>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[#FAF7F5] rounded-xl py-3">
                    <p className="text-lg font-extrabold text-stone-900">{shopSets.length}</p>
                    <p className="text-[11px] text-stone-500">이달 아트</p>
                  </div>
                  <div className="bg-[#FAF7F5] rounded-xl py-3">
                    <p className="text-lg font-extrabold text-stone-900">{shopSales.length}</p>
                    <p className="text-[11px] text-stone-500">매출 기록</p>
                  </div>
                  <div className="bg-[#FAF7F5] rounded-xl py-3">
                    <p className="text-lg font-extrabold text-stone-900">{approxShopMB}MB</p>
                    <p className="text-[11px] text-stone-500">예상 용량</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/70 shadow-sm flex flex-col gap-3">
                <h2 className="text-sm font-bold text-stone-900">이 샵 ZIP 백업 및 복원</h2>
                <button
                  onClick={handleExportShopZip}
                  disabled={isBackupWorking}
                  className="w-full py-3.5 rounded-xl bg-stone-900 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition"
                  {...editObject({ id: 'settings.backup', kind: 'button' })}
                >
                  <Download className="w-4 h-4" />
                  {isBackupWorking ? '처리 중...' : '현재 샵 ZIP 백업 다운로드'}
                </button>
                <button
                  onClick={() => zipInputRef.current?.click()}
                  disabled={isBackupWorking}
                  className="b-pink-action w-full py-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition"
                  {...editObject({ id: 'settings.restore', kind: 'button' })}
                >
                  <Upload className="w-4 h-4" />
                  ZIP 백업 파일 복원하기
                </button>
                <input
                  ref={zipInputRef}
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={handleImportShopZip}
                />
                <p className="text-[11px] text-stone-400">
                  파일명: {sanitizeFileName(activeShop.name)}_네일아트북_백업_YYYYMMDD.zip
                </p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/70 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-rose-400" />
                  <h2 className="text-sm font-bold text-stone-900">홈 화면에 추가</h2>
                </div>
                <p className="text-xs text-stone-500 leading-relaxed">
                  네일 아트북을 앱처럼 전체화면으로 실행하고 언제든 빠르게 열 수 있습니다.
                </p>
                <button
                  onClick={installApp}
                  className="b-pink-action w-full mt-3 py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  홈 화면에 추가
                </button>
              </div>

              <p className="text-center text-[11px] text-stone-400 py-2">
                Powered by JUNIAD App Studio
              </p>
            </div>
          )}
        </main>

        {/* Bottom Tab Navigation: 홈 / 목록 / 매출·랭킹 / 즐겨찾기 / 설정 */}
        <nav
          className="safe-bottom-nav fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 bg-white/95 backdrop-blur-md border-t border-stone-200/80 px-2 py-2 flex items-center justify-around"
          {...editObject({ id: 'nav.bottom', kind: 'nav' })}
        >
          <button
            onClick={() => {
              setActiveShopId(null);
              setDetailSetId(null);
            }}
            className="flex flex-col items-center gap-1 px-2 py-1 rounded-xl text-stone-400 transition"
            {...editObject({ id: 'nav.home', kind: 'button' })}
          >
            <span {...editIcon('nav.home.icon', 'store')}>
              <Home className="w-5 h-5" />
            </span>
            <span
              className="text-[11px]"
              {...editObject({
                id: 'nav.home.label',
                kind: 'text',
                editableText: true,
              })}
            >
              홈
            </span>
          </button>

          <button
            onClick={() => {
              setDetailSetId(null);
              setActiveTab('designs');
            }}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl transition ${
              activeTab === 'designs' && !detailSetId ? 'text-rose-500 font-bold' : 'text-stone-400'
            }`}
            {...editObject({ id: 'nav.art', kind: 'button' })}
          >
            <span {...editIcon('nav.art.icon', 'sparkle')}>
              <Sparkles className="w-5 h-5" />
            </span>
            <span
              className="text-[11px]"
              {...editObject({
                id: 'nav.art.label',
                kind: 'text',
                editableText: true,
              })}
            >
              목록
            </span>
          </button>

          <button
            onClick={() => {
              setDetailSetId(null);
              setActiveTab('analytics');
            }}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl transition ${
              activeTab === 'analytics' && !detailSetId
                ? 'text-rose-500 font-bold'
                : 'text-stone-400'
            }`}
            {...editObject({ id: 'nav.analytics', kind: 'button' })}
          >
            <span {...editIcon('nav.analytics.icon', 'chart')}>
              <Trophy className="w-5 h-5" />
            </span>
            <span
              className="text-[11px]"
              {...editObject({
                id: 'nav.analytics.label',
                kind: 'text',
                editableText: true,
              })}
            >
              매출·랭킹
            </span>
          </button>

          <button
            onClick={() => {
              setDetailSetId(null);
              setActiveTab('favorites');
              setEditingFavorites(false);
            }}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl transition ${
              activeTab === 'favorites' && !detailSetId
                ? 'text-rose-500 font-bold'
                : 'text-stone-400'
            }`}
            {...editObject({ id: 'nav.favorites', kind: 'button' })}
          >
            <span {...editIcon('nav.favorites.icon', 'heart')}>
              <Star className="w-5 h-5" />
            </span>
            <span
              className="text-[11px]"
              {...editObject({
                id: 'nav.favorites.label',
                kind: 'text',
                editableText: true,
              })}
            >
              즐겨찾기
            </span>
          </button>

          <button
            onClick={() => {
              setDetailSetId(null);
              setActiveTab('settings');
            }}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl transition ${
              activeTab === 'settings' && !detailSetId
                ? 'text-rose-500 font-bold'
                : 'text-stone-400'
            }`}
            {...editObject({ id: 'nav.settings', kind: 'button' })}
          >
            <span {...editIcon('nav.settings.icon', 'settings')}>
              <Settings className="w-5 h-5" />
            </span>
            <span
              className="text-[11px]"
              {...editObject({
                id: 'nav.settings.label',
                kind: 'text',
                editableText: true,
              })}
            >
              설정
            </span>
          </button>
        </nav>

        {/* -------------------- [SHOP EDIT MODAL] -------------------- */}
        {isShopModalOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end justify-center">
            <div className="w-full max-w-[480px] bg-[#FAF7F5] rounded-t-3xl overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-white border-b border-stone-200/70 flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900">샵 정보 수정</h2>
                <button
                  onClick={() => setIsShopModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <form onSubmit={handleSaveShop} className="p-5 flex flex-col gap-3.5">
                <input
                  type="text"
                  required
                  placeholder="샵 이름"
                  value={shopForm.name}
                  onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
                <input
                  type="text"
                  placeholder="원장님 성함 / 한 줄 메모 (선택)"
                  value={shopForm.memo}
                  onChange={(e) => setShopForm({ ...shopForm, memo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
                <input
                  type="text"
                  placeholder="인스타그램 ID (@ 제외)"
                  value={shopForm.instagram}
                  onChange={(e) => setShopForm({ ...shopForm, instagram: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-stone-900 text-white font-bold text-sm mt-1"
                >
                  저장하기
                </button>
              </form>
            </div>
          </div>
        )}

        {/* -------------------- [SET ADD/EDIT MODAL] -------------------- */}
        {isSetFormOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end justify-center">
            <div className="w-full max-w-[480px] max-h-[92vh] bg-[#FAF7F5] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-white border-b border-stone-200/70 flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900">
                  {editingSet ? '이달의 아트 수정' : '새 이달의 아트'}
                </h2>
                <button
                  onClick={() => setIsSetFormOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <form
                onSubmit={handleSaveSet}
                className="p-5 overflow-y-auto flex flex-col gap-4"
                {...editObject({ id: 'art.form', kind: 'panel' })}
              >
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-stone-600">아트 가로 사진</label>
                  {setForm.image && (
                    <img
                      src={setForm.image}
                      alt="미리보기"
                      className="w-full h-28 object-cover rounded-2xl border border-stone-200"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCropModal({
                          open: true,
                          mode: 'camera',
                          initialImage: null,
                          target: 'set',
                        })
                      }
                      className="py-3 px-3 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      {...editObject({ id: 'art.form.camera', kind: 'button' })}
                    >
                      <Camera className="w-4 h-4 text-rose-300" />
                      카메라 가로 촬영
                    </button>
                    <button
                      type="button"
                      onClick={() => albumInputRef.current?.click()}
                      className="py-3 px-3 rounded-xl bg-white border border-stone-300 text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5"
                      {...editObject({ id: 'art.form.album', kind: 'button' })}
                    >
                      <ImageIcon className="w-4 h-4 text-rose-400" />
                      앨범에서 크롭
                    </button>
                    <input
                      ref={albumInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAlbumPick(e, 'set')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-stone-600 block mb-1">월</label>
                    <input
                      type="month"
                      value={setForm.month}
                      onChange={(e) => setSetForm({ ...setForm, month: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-600 block mb-1">기본 가격(원)</label>
                    <input
                      type="number"
                      placeholder="예: 70000"
                      value={setForm.price}
                      onChange={(e) => setSetForm({ ...setForm, price: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">아트명 *</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 1번 시럽 체크 5종 아트"
                    value={setForm.title}
                    onChange={(e) => setSetForm({ ...setForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">아트 메모</label>
                  <textarea
                    rows={2}
                    placeholder="소요시간, 오버레이 여부 등"
                    value={setForm.memo}
                    onChange={(e) => setSetForm({ ...setForm, memo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 resize-none"
                  />
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">개별 아트 기록</h3>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        사진 없이 번호, 젤, 파츠와 추가금을 등록합니다.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addInlineDesign}
                      className="b-pink-action px-2.5 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      아트 추가
                    </button>
                  </div>

                  {setForm.designs.length === 0 ? (
                    <p className="text-xs text-stone-400 text-center py-3">
                      등록할 개별 아트를 추가해주세요.
                    </p>
                  ) : (
                    setForm.designs.map((design, index) => (
                      <div
                        key={design.id}
                        className="w-full rounded-xl bg-[#FAF7F5] border border-stone-200 p-2 flex flex-col gap-1.5"
                      >
                        <div className="grid grid-cols-[calc(25%-10px)_1fr_28px] gap-1.5 items-center">
                          <input
                            value={design.name || ''}
                            onChange={(event) =>
                              updateInlineDesign(design.id, 'name', event.target.value)
                            }
                            aria-label={`개별 아트 ${index + 1} 번호와 이름`}
                            placeholder="번호/이름"
                            className="min-w-0 w-full px-2 py-2 rounded-lg bg-white border border-stone-200 text-[11px] text-center"
                          />
                          <input
                            value={design.gels || ''}
                            onChange={(event) =>
                              updateInlineDesign(design.id, 'gels', event.target.value)
                            }
                            aria-label={`개별 아트 ${index + 1} 메모`}
                            placeholder="메모"
                            className="min-w-0 w-full px-2 py-2 rounded-lg bg-white border border-stone-200 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => removeInlineDesign(design.id)}
                            className="w-7 h-8 flex items-center justify-center rounded-lg text-rose-500"
                            aria-label={`${design.name || `개별 아트 ${index + 1}`} 삭제`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="submit"
                  className="b-pink-action w-full py-3.5 rounded-2xl font-bold text-sm shadow-sm active:scale-[0.98] transition"
                  {...editObject({ id: 'art.form.save', kind: 'button' })}
                >
                  {editingSet ? '수정 저장' : '아트 저장하기'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* -------------------- [INDIVIDUAL DESIGN MODAL] -------------------- */}
        {isDesignModalOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end justify-center">
            <div className="w-full max-w-[480px] max-h-[90vh] bg-[#FAF7F5] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-white border-b border-stone-200/70 flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900">
                  {editingDesignId ? '개별 아트 수정' : '개별 아트 추가'}
                </h2>
                <button
                  onClick={() => setIsDesignModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <form onSubmit={handleSaveDesign} className="p-5 overflow-y-auto flex flex-col gap-3.5">
                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">번호 / 이름</label>
                  <input
                    type="text"
                    required
                    value={designForm.name}
                    onChange={(e) => setDesignForm({ ...designForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 block mb-1">메모</label>
                  <input
                    type="text"
                    placeholder="간단한 메모를 입력하세요"
                    value={designForm.gels}
                    onChange={(e) => setDesignForm({ ...designForm, gels: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-rose-400 text-white font-bold text-sm mt-1"
                >
                  저장하기
                </button>
              </form>
            </div>
          </div>
        )}

        {/* -------------------- [SALE MODAL] -------------------- */}
        {isSaleModalOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            {...editObject({ id: 'sale.modal', kind: 'popup' })}
          >
            <div className="w-full max-w-[480px] bg-[#FAF7F5] rounded-t-3xl overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-white border-b border-stone-200/70 flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900">판매 매출 기록 추가</h2>
                <button
                  onClick={() => setIsSaleModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <form onSubmit={handleSaveSale} className="p-5 flex flex-col gap-3.5">
                <select
                  value={saleForm.setId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const found = shopSets.find((s) => s.id === id);
                    setSaleForm({
                      ...saleForm,
                      setId: id,
                      amount: found ? String(found.price || '') : saleForm.amount,
                    });
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
                >
                  {shopSets.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.month}] {s.title} ({formatKRW(s.price)})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={saleForm.date}
                    onChange={(e) => setSaleForm({ ...saleForm, date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
                  />
                  <select
                    value={saleForm.payment}
                    onChange={(e) => setSaleForm({ ...saleForm, payment: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
                  >
                    <option value="카드">카드</option>
                    <option value="계좌이체">계좌이체</option>
                    <option value="현금">현금</option>
                    <option value="회원권">회원권 차감</option>
                  </select>
                </div>
                <input
                  type="number"
                  required
                  placeholder="결제 금액(원)"
                  value={saleForm.amount}
                  onChange={(e) => setSaleForm({ ...saleForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm font-bold text-rose-500"
                />
                <input
                  type="text"
                  placeholder="메모 (선택: 파츠 추가 등)"
                  value={saleForm.memo}
                  onChange={(e) => setSaleForm({ ...saleForm, memo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-stone-900 text-white font-bold text-sm mt-1"
                >
                  매출 기록 저장
                </button>
              </form>
            </div>
          </div>
        )}

        {/* -------------------- [CONFIRM MODAL] -------------------- */}
        {showInstallGuide && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center">
            <div className="w-full max-w-[480px] bg-[#FAF7F5] rounded-t-3xl p-5 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <img
                  src={`${import.meta.env.BASE_URL}icons/apple-touch-icon-v3.png`}
                  alt="Nail Artbook 앱 아이콘"
                  className="w-[84px] h-[84px] rounded-[24px] shadow-md"
                />
                <h2 className="text-xl font-extrabold text-stone-900 mt-4">네일 아트북</h2>
                <p className="text-xs text-stone-500 mt-1">
                  홈 화면에 추가하여 앱처럼 사용하세요.
                </p>
              </div>
              <ol className="mt-4 flex flex-col gap-2 text-sm text-stone-700">
                <li>1. iPhone Safari 하단의 공유 버튼을 누릅니다.</li>
                <li>2. 메뉴에서 <strong>홈 화면에 추가</strong>를 선택합니다.</li>
                <li>3. 오른쪽 위 <strong>추가</strong>를 누르면 완료됩니다.</li>
              </ol>
              <button
                onClick={() => setShowInstallGuide(false)}
                className="b-pink-action w-full mt-4 py-3 rounded-xl border text-sm font-bold"
              >
                확인
              </button>
            </div>
          </div>
        )}

        {confirmState.open && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-5">
            <div className="w-full max-w-[340px] bg-white rounded-3xl p-5 shadow-2xl">
              <h3 className="text-base font-bold text-stone-900">{confirmState.title}</h3>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">{confirmState.message}</p>
              <div className="flex gap-2.5 mt-5">
                <button
                  onClick={() =>
                    setConfirmState({ open: false, title: '', message: '', onConfirm: null })
                  }
                  className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
                >
                  취소
                </button>
                <button
                  onClick={confirmState.onConfirm}
                  className="danger-confirm-button flex-1 py-2.5 rounded-xl bg-rose-500 text-xs font-bold"
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        )}

        {/* -------------------- [HORIZONTAL CROP CAMERA MODAL] -------------------- */}
        {cropModal.open && (
          <HorizontalCropModal
            mode={cropModal.mode}
            initialImage={cropModal.initialImage}
            onClose={() =>
              setCropModal({ open: false, mode: 'camera', initialImage: null, target: 'set' })
            }
            onConfirm={(dataUrl) => {
              const tgt = cropModal.target;
              setCropModal({ open: false, mode: 'camera', initialImage: null, target: 'set' });
              if (tgt === 'quickCamera') {
                openAddSetForm(dataUrl);
                showToast('가로 크롭 사진으로 새 아트를 등록합니다.');
              } else if (tgt === 'design') {
                setDesignForm((prev) => ({ ...prev, photo: dataUrl }));
                showToast('개별 아트 사진이 적용되었습니다.');
              } else {
                setSetForm((prev) => ({ ...prev, image: dataUrl }));
                showToast('가로 크롭 사진이 적용되었습니다.');
              }
            }}
          />
        )}
      </div>
    </div>
  );
}