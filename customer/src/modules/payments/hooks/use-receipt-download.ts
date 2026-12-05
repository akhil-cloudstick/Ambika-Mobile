import { useState } from "react";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { showAlert } from "@/common/components/ui/AppAlert";
import { messageFrom } from "@/common/services/httpClient";
import * as paymentsApi from "@/common/services/paymentService";

import type { LoanPayment } from "@/common/types/payment-types";

export function useReceiptDownload() {
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  async function downloadReceipt(payment: LoanPayment) {
    setDownloadingId(payment.id);
    try {
      const { url, headers } = await paymentsApi.getReceiptDownloadInfo(payment.id);
      const destination = new File(Paths.cache, `receipt-${payment.id}.pdf`);
      const file = await File.downloadFileAsync(url, destination, { headers, idempotent: true });
      try {
        await Print.printAsync({ uri: file.uri });
      } catch {
        // Some Android configurations reject printAsync's uri path; fall back to the share sheet.
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
      }
    } catch (err) {
      showAlert("Could not download receipt", messageFrom(err, "Please try again later."));
    } finally {
      setDownloadingId(null);
    }
  }

  return { downloadingId, downloadReceipt };
}
