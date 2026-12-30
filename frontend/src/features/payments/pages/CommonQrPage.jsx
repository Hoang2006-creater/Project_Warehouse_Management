import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProductsQuery } from '@/features/products/hooks/useProducts';
import { cn } from '@/lib/utils';
import { BANK_TX_MATCH_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatBankTxStatusLabel,
  formatPriceDigits,
  formatVietnamDateTime,
  formatVnd,
  parsePriceDigits,
} from '@/utils/formatters';
import {
  useBankTransactionsQuery,
  useConfirmTransactionMutation,
  useIgnoreTransactionMutation,
  useQrConfigQuery,
  useSimulateTransactionMutation,
  useTransactionSuggestionsQuery,
  useUpsertQrConfigMutation,
} from '../hooks/usePayments';

const VIETNAM_BANKS = [
  { code: 'MB', name: 'MB Bank (Quân Đội)' },
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'ACB', name: 'ACB (Á Châu)' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'TPB', name: 'TPBank' },
  { code: 'ICB', name: 'VietinBank' },
];

function ReconciliationModal({ transaction, onClose }) {
  const navigate = useNavigate();
  const { data: suggestions, isLoading } = useTransactionSuggestionsQuery(transaction?.id);
  const { data: productsData } = useProductsQuery({ page: 0, size: 100, status: 'ACTIVE' });
  const confirmMutation = useConfirmTransactionMutation();

  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState(0);
  const [manualMode, setManualMode] = useState(false);
  const [manualItems, setManualItems] = useState([]);
  const [note, setNote] = useState('');

  const activeProducts = productsData?.page?.items ?? [];
  const candidates = suggestions?.candidates ?? [];

  useEffect(() => {
    setSelectedCandidateIdx(0);
    setManualMode(false);
    setManualItems([]);
    setNote('');
  }, [transaction?.id]);

  if (!transaction) return null;

  const selectedCandidate = !manualMode ? candidates[selectedCandidateIdx] : null;
  const manualTotal = manualItems.reduce(
    (sum, it) => sum + Number(it.quantity || 0) * Number(it.sellingPrice || 0),
    0
  );

  const handleAddManualProduct = (prod) => {
    setManualItems((prev) => {
      const idx = prev.findIndex((x) => x.productId === prod.id);
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, quantity: x.quantity + 1 } : x));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          sellingPrice: Number(prod.sellingPrice),
          quantity: 1,
        },
      ];
    });
  };

  const handleConfirm = async () => {
    const items = manualMode
      ? manualItems.map((it) => ({ productId: it.productId, quantity: Number(it.quantity) }))
      : (selectedCandidate?.items ?? []).map((it) => ({
          productId: it.productId,
          quantity: Number(it.quantity),
        }));

    if (items.length === 0) {
      toast.error('Vui lòng chọn một tổ hợp gợi ý hoặc tự chọn sản phẩm');
      return;
    }

    try {
      const res = await confirmMutation.mutateAsync({
        transactionId: transaction.id,
        payload: { items, note: note.trim() || null },
      });
      toast.success(
        `Đã xác nhận giao dịch ${transaction.transactionCode}, tạo đơn ${res.data?.matchedOrderCode || ''} và trừ kho!`
      );
      onClose();
      if (res.data?.matchedOrderId) {
        navigate(`/orders/${res.data.matchedOrderId}`);
      }
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể xác nhận giao dịch').message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reconcile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={confirmMutation.isPending ? undefined : onClose}
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant/50 pb-4">
          <div>
            <h2 id="reconcile-modal-title" className="text-headline-sm text-on-surface">
              Đối soát &amp; Xác nhận giao dịch {transaction.transactionCode}
            </h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Số tiền nhận:{' '}
              <strong className="tabular-nums text-primary">{formatVnd(transaction.amount)}</strong>{' '}
              · {transaction.senderName || 'Khách lẻ'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-outline hover:bg-surface-container-low"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toggle Suggested vs Manual */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setManualMode(false)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-label-md font-medium',
              !manualMode
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant'
            )}
          >
            Tổ hợp khớp tự động ({candidates.length})
          </button>
          <button
            type="button"
            onClick={() => setManualMode(true)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-label-md font-medium',
              manualMode
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant'
            )}
          >
            Chọn món thủ công
          </button>
        </div>

        {!manualMode ? (
          <div className="mt-4 space-y-2.5">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-surface-container-low" />
                ))}
              </div>
            ) : candidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-body-md text-amber-900">
                Không tìm thấy tổ hợp sản phẩm nào có tổng bằng chính xác{' '}
                <strong>{formatVnd(transaction.amount)}</strong>. Bạn có thể chuyển sang tab{' '}
                <strong>Chọn món thủ công</strong>.
              </div>
            ) : (
              candidates.map((cand, idx) => {
                const selected = idx === selectedCandidateIdx;
                return (
                  <button
                    key={`${cand.summaryLabel}-${idx}`}
                    type="button"
                    onClick={() => setSelectedCandidateIdx(idx)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all',
                      selected
                        ? 'border-primary bg-primary-fixed/30 ring-2 ring-primary/20'
                        : 'border-outline-variant/60 bg-surface-bright hover:border-primary/40'
                    )}
                  >
                    <div>
                      <p className="font-semibold text-on-surface">{cand.summaryLabel}</p>
                      <p className="mt-0.5 text-label-sm text-outline">
                        {cand.totalQuantity} sản phẩm · Khớp 100% số tiền chuyển khoản
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="whitespace-nowrap font-bold tabular-nums text-primary">
                        {formatVnd(cand.totalAmount)}
                      </p>
                      {selected && <Badge variant="primary">Đang chọn</Badge>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {activeProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleAddManualProduct(p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-outline-variant/70 bg-surface-bright px-3 py-1.5 text-label-md hover:border-primary"
                >
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  <span>{p.name}</span>
                  <span className="tabular-nums text-outline">({formatVnd(p.sellingPrice)})</span>
                </button>
              ))}
            </div>
            {manualItems.length > 0 && (
              <div className="space-y-2 rounded-xl border border-outline-variant/60 p-3">
                {manualItems.map((it) => (
                  <div key={it.productId} className="flex items-center justify-between text-body-md">
                    <span className="font-medium">
                      {it.quantity}× {it.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-semibold">
                        {formatVnd(it.quantity * it.sellingPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setManualItems((prev) => prev.filter((x) => x.productId !== it.productId))
                        }
                        className="text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <p className="border-t border-outline-variant/50 pt-2 text-right font-bold tabular-nums text-primary">
                  Tổng đã chọn: {formatVnd(manualTotal)}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <Label htmlFor="reconcile-note" className="mb-1.5">
            Ghi chú đối soát
          </Label>
          <Input
            id="reconcile-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Đã đối chiếu đúng món khách gọi tại quầy..."
            className="h-10"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-outline-variant/50 pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={confirmMutation.isPending}
            onClick={onClose}
          >
            Quay lại
          </Button>
          <Button
            type="button"
            disabled={
              confirmMutation.isPending ||
              (!manualMode && !selectedCandidate) ||
              (manualMode && manualItems.length === 0)
            }
            onClick={handleConfirm}
          >
            {confirmMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>Xác nhận giao dịch &amp; Trừ kho</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CommonQrPage() {
  const navigate = useNavigate();
  const { data: qrConfig, isLoading: qrLoading } = useQrConfigQuery();
  const [statusFilter, setStatusFilter] = useState('');
  const { data: txListData, isLoading: txLoading, refetch } = useBankTransactionsQuery({
    status: statusFilter || undefined,
    page: 0,
    size: 20,
  });

  const saveQrMutation = useUpsertQrConfigMutation();
  const simulateMutation = useSimulateTransactionMutation();
  const ignoreMutation = useIgnoreTransactionMutation();

  const [bankCode, setBankCode] = useState('MB');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [defaultDescription, setDefaultDescription] = useState('Thanh toan So Quay');
  const [qrImgFailed, setQrImgFailed] = useState(false);

  const [simAmountText, setSimAmountText] = useState('');
  const [simSender, setSimSender] = useState('');
  const [simContent, setSimContent] = useState('');
  const [reconcileTarget, setReconcileTarget] = useState(null);

  useEffect(() => {
    if (qrConfig) {
      setBankCode(qrConfig.bankCode || 'MB');
      setAccountNumber(qrConfig.accountNumber || '');
      setAccountHolder(qrConfig.accountHolder || '');
      setDefaultDescription(qrConfig.defaultDescription || '');
      setQrImgFailed(false);
    }
  }, [qrConfig]);

  const transactions = txListData?.page?.items ?? [];

  const handleSaveQrConfig = async (e) => {
    e.preventDefault();
    if (!accountNumber.trim() || !accountHolder.trim()) {
      toast.error('Vui lòng nhập đầy đủ số tài khoản và tên chủ tài khoản');
      return;
    }
    const bank = VIETNAM_BANKS.find((b) => b.code === bankCode) || VIETNAM_BANKS[0];
    try {
      await saveQrMutation.mutateAsync({
        bankCode: bank.code,
        bankName: bank.name,
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim(),
        qrTemplate: 'compact2',
        defaultDescription: defaultDescription.trim() || null,
      });
      toast.success('Đã lưu cấu hình tài khoản ngân hàng & QR chung');
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể lưu cấu hình QR').message);
    }
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    const amount = parsePriceDigits(simAmountText);
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Vui lòng nhập số tiền chuyển khoản hợp lệ (> 0)');
      return;
    }
    try {
      const res = await simulateMutation.mutateAsync({
        amount,
        senderName: simSender.trim() || null,
        transferContent: simContent.trim() || null,
      });
      toast.success(`Đã ghi nhận giao dịch ${res.data?.transactionCode} (${formatVnd(amount)})`);
      setSimAmountText('');
      setSimSender('');
      setSimContent('');
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể tạo giao dịch giả lập').message);
    }
  };

  const handleIgnore = async (tx) => {
    try {
      await ignoreMutation.mutateAsync(tx.id);
      toast.info(`Đã bỏ qua giao dịch ${tx.transactionCode}`);
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể bỏ qua giao dịch').message);
    }
  };

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH2-09 & NH5-28 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Thanh toán QR chung &amp; Đối soát giao dịch
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Cấu hình mã VietQR tĩnh tại quầy, giả lập tiền vào ngân hàng, tìm tổ hợp sản phẩm khớp
            số tiền và xác nhận trừ kho tự động.
          </p>
        </div>

        <Button type="button" variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" />
          <span>Làm mới giao dịch</span>
        </Button>
      </section>

      {/* Top Row: QR Config + QR Preview + Simulate Transfer (T06) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bank Account & QR Preview (7/12) */}
        <section className="grid grid-cols-1 gap-5 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm sm:grid-cols-12 lg:col-span-7">
          <form onSubmit={handleSaveQrConfig} className="space-y-3.5 sm:col-span-7">
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-primary" />
              <h2 className="text-headline-sm text-on-surface">Tài khoản nhận QR chung</h2>
            </div>

            <div>
              <Label htmlFor="qr-bank" className="mb-1">
                Ngân hàng
              </Label>
              <select
                id="qr-bank"
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                className="h-10 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface"
              >
                {VIETNAM_BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="qr-account" className="mb-1">
                Số tài khoản
              </Label>
              <Input
                id="qr-account"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="VD: 0987654321"
                className="h-10 tabular-nums"
              />
            </div>

            <div>
              <Label htmlFor="qr-holder" className="mb-1">
                Chủ tài khoản (không dấu)
              </Label>
              <Input
                id="qr-holder"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="VD: NGUYEN VAN A"
                className="h-10 uppercase"
              />
            </div>

            <div>
              <Label htmlFor="qr-desc" className="mb-1">
                Nội dung chuyển khoản mặc định
              </Label>
              <Input
                id="qr-desc"
                value={defaultDescription}
                onChange={(e) => setDefaultDescription(e.target.value)}
                placeholder="Thanh toan So Quay"
                className="h-10"
              />
            </div>

            <Button type="submit" disabled={saveQrMutation.isPending} className="w-full">
              {saveQrMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Lưu &amp; Tạo mã QR chung</span>
            </Button>
          </form>

          {/* QR Display Box */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/40 bg-primary-fixed/15 p-4 text-center sm:col-span-5">
            {qrLoading ? (
              <div className="h-44 w-44 animate-pulse rounded-xl bg-surface-container-low" />
            ) : qrConfig ? (
              <>
                {!qrImgFailed && qrConfig.qrImageUrl ? (
                  <img
                    src={qrConfig.qrImageUrl}
                    alt={`VietQR ${qrConfig.bankCode} ${qrConfig.accountNumber}`}
                    onError={() => setQrImgFailed(true)}
                    className="h-48 w-48 rounded-xl border border-outline-variant bg-white object-contain p-1.5 shadow-sm"
                  />
                ) : (
                  <div className="flex h-44 w-44 flex-col items-center justify-center rounded-xl border border-primary/30 bg-white p-3">
                    <QrCode className="h-24 w-24 text-primary" />
                    <p className="mt-1 text-[11px] font-semibold text-on-surface">
                      VietQR · {qrConfig.bankCode}
                    </p>
                  </div>
                )}
                <p className="mt-3 text-title-md font-bold text-on-surface">
                  {qrConfig.accountHolder}
                </p>
                <p className="text-label-md tabular-nums text-primary">
                  {qrConfig.bankCode} · {qrConfig.accountNumber}
                </p>
                <p className="mt-1 text-[11px] text-outline">
                  Đặt mã QR chung này tại quầy để khách quét chuyển khoản nhanh
                </p>
              </>
            ) : (
              <>
                <QrCode className="h-16 w-16 text-primary/60" />
                <p className="mt-2 text-title-md text-on-surface">Chưa cấu hình QR chung</p>
                <p className="mt-1 text-label-sm text-outline">
                  Nhập thông tin tài khoản bên cạnh để tạo mã VietQR tĩnh cho cửa hàng.
                </p>
              </>
            )}
          </div>
        </section>

        {/* Simulated Bank Transfer Panel (5/12 — T06) */}
        <section className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm lg:col-span-5">
          <form onSubmit={handleSimulate} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-tertiary" />
                <h2 className="text-headline-sm text-on-surface">Giả lập giao dịch tiền vào</h2>
              </div>
              <Badge variant="outline">Lưu DB thật</Badge>
            </div>
            <p className="text-label-md text-on-surface-variant">
              Mô phỏng thông báo tiền vào ngân hàng (như webhook SePay) để kiểm thử tìm tổ hợp món
              và xác nhận trừ kho.
            </p>

            <div>
              <Label htmlFor="sim-amount" className="mb-1">
                Số tiền chuyển khoản (₫) <span className="text-error">*</span>
              </Label>
              <Input
                id="sim-amount"
                type="text"
                inputMode="numeric"
                value={simAmountText}
                onChange={(e) => setSimAmountText(formatPriceDigits(e.target.value))}
                placeholder="VD: 55.000"
                className="h-11 text-title-md font-semibold tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sim-sender" className="mb-1">
                  Người chuyển
                </Label>
                <Input
                  id="sim-sender"
                  value={simSender}
                  onChange={(e) => setSimSender(e.target.value)}
                  placeholder="VD: Chị Lan"
                  className="h-10"
                />
              </div>
              <div>
                <Label htmlFor="sim-content" className="mb-1">
                  Nội dung CK
                </Label>
                <Input
                  id="sim-content"
                  value={simContent}
                  onChange={(e) => setSimContent(e.target.value)}
                  placeholder="VD: CK tien ca phe"
                  className="h-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={simulateMutation.isPending}
              className="h-11 w-full bg-tertiary text-white hover:bg-tertiary/90"
            >
              {simulateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Giả lập nhận tiền vào tài khoản</span>
            </Button>
          </form>
        </section>
      </div>

      {/* Bottom: Bank Transactions & T07 Reconciliation Table */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/50 p-5">
          <div>
            <h2 className="text-headline-sm text-on-surface">
              Lịch sử giao dịch ngân hàng &amp; Đối soát tổ hợp món
            </h2>
            <p className="text-label-md text-outline">
              Chờ xác nhận: <strong>{txListData?.pendingCount ?? 0}</strong> · Đã xác nhận:{' '}
              <strong>{txListData?.confirmedCount ?? 0}</strong> · Bỏ qua:{' '}
              <strong>{txListData?.ignoredCount ?? 0}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { val: '', label: 'Tất cả' },
              { val: BANK_TX_MATCH_STATUS.PENDING, label: 'Chờ xác nhận' },
              { val: BANK_TX_MATCH_STATUS.CONFIRMED, label: 'Đã xác nhận' },
              { val: BANK_TX_MATCH_STATUS.IGNORED, label: 'Đã bỏ qua' },
            ].map((tab) => (
              <button
                key={tab.val || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(tab.val)}
                className={cn(
                  'rounded-full px-3 py-1 text-label-sm font-medium',
                  statusFilter === tab.val
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {txLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center text-body-md text-outline">
            Chưa có giao dịch ngân hàng nào. Hãy dùng khung &quot;Giả lập giao dịch tiền vào&quot;
            phía trên để trải nghiệm đối soát QR chung.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                  <th className="px-4 py-3.5">Mã GD &amp; Thời gian</th>
                  <th className="px-3 py-3.5">Người chuyển &amp; Nội dung</th>
                  <th className="px-3 py-3.5 text-right">Số tiền</th>
                  <th className="px-3 py-3.5">Trạng thái</th>
                  <th className="px-3 py-3.5">Đơn hàng khớp</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 text-body-md">
                {transactions.map((tx) => {
                  const isPending = tx.matchStatus === BANK_TX_MATCH_STATUS.PENDING;
                  return (
                    <tr key={tx.id} className="hover:bg-surface-container-low/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold tabular-nums text-on-surface">
                          {tx.transactionCode}
                        </p>
                        <p className="text-label-sm tabular-nums text-outline">
                          {formatVietnamDateTime(tx.transactionAt)}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-on-surface">{tx.senderName || 'Khách lẻ'}</p>
                        <p className="max-w-[260px] truncate text-label-sm text-outline">
                          {tx.transferContent || '—'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right text-title-md font-bold tabular-nums text-primary">
                        +{formatVnd(tx.amount)}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge
                          variant={
                            tx.matchStatus === BANK_TX_MATCH_STATUS.CONFIRMED
                              ? 'primary'
                              : isPending
                                ? 'secondary'
                                : 'outline'
                          }
                        >
                          {formatBankTxStatusLabel(tx.matchStatus)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5">
                        {tx.matchedOrderId ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${tx.matchedOrderId}`)}
                            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                          >
                            <span>{tx.matchedOrderCode}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="text-outline">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isPending && (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setReconcileTarget(tx)}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>Tìm tổ hợp &amp; Xác nhận</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              title="Bỏ qua giao dịch này"
                              onClick={() => handleIgnore(tx)}
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ReconciliationModal
        transaction={reconcileTarget}
        onClose={() => setReconcileTarget(null)}
      />
    </DashboardLayout>
  );
}
