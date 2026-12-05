import "server-only";
import { Document, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Prisma } from "@prisma/client";
import type { PriceBreakup } from "@/lib/pricing";
import { PURITY_LABEL, type Purity } from "@/lib/pricing";
import type { StoreSettings } from "@/lib/settings";
import type { AddressSnapshot } from "./orders";
import { stateCode } from "./states";
import { rupeesInWords } from "./words";

/** HSN for articles of jewellery of precious metal. */
const HSN = "7113";

type OrderForInvoice = Prisma.OrderGetPayload<{ include: { items: true } }>;

interface LineBreakup {
  unit: PriceBreakup | null;
  subtotal: number;
  makingDiscount: number;
  couponDiscount: number;
  taxable: number;
  gst: number;
  purity?: Purity;
  netWeight?: number;
  grossWeight?: number;
  huid?: string | null;
}

// Built-in Helvetica has no ₹ glyph, so amounts use "Rs." (standard on Indian invoices).
const rs = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const C = { maroon: "#5B0E1A", gold: "#B8892B", line: "#E3D2AD", soft: "#5C4636", ivory: "#FBF6EC" };

const s = StyleSheet.create({
  page: { padding: 36, fontSize: 9, fontFamily: "Helvetica", color: "#2A1A12" },
  header: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 2, borderBottomColor: C.gold, paddingBottom: 10 },
  brand: { fontSize: 20, fontFamily: "Helvetica-Bold", color: C.maroon, letterSpacing: 3 },
  sub: { fontSize: 8, color: C.gold, letterSpacing: 4, marginTop: 2 },
  title: { fontSize: 12, fontFamily: "Helvetica-Bold", color: C.maroon, textAlign: "right" },
  muted: { color: C.soft },
  row: { flexDirection: "row" },
  box: { flex: 1, padding: 8, borderWidth: 1, borderColor: C.line, marginTop: 10 },
  label: { fontSize: 7, color: C.gold, fontFamily: "Helvetica-Bold", letterSpacing: 1, marginBottom: 3 },
  th: { backgroundColor: C.maroon, color: "#F5E6BD", fontFamily: "Helvetica-Bold", fontSize: 7.5, padding: 4 },
  td: { padding: 4, borderBottomWidth: 1, borderBottomColor: C.line },
  right: { textAlign: "right" },
  bold: { fontFamily: "Helvetica-Bold" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
});

const COLS = [
  { key: "item", label: "Item", w: "34%" },
  { key: "hsn", label: "HSN", w: "7%" },
  { key: "wt", label: "Net / Gross wt", w: "13%" },
  { key: "qty", label: "Qty", w: "5%" },
  { key: "value", label: "Value", w: "14%" },
  { key: "disc", label: "Discount", w: "12%" },
  { key: "taxable", label: "Taxable", w: "15%" },
] as const;

function InvoiceDoc({ order, store }: { order: OrderForInvoice; store: StoreSettings }) {
  const addr = order.shippingAddress as unknown as AddressSnapshot;
  const snapshot = order.rateSnapshot as { gstRate?: number; roundOff?: number; rates?: Record<string, number> };
  const gstRate = snapshot.gstRate ?? 0.03;
  const intra = !!store.state && store.state === order.placeOfSupply;
  const lines = order.items.map((i) => ({ item: i, b: i.breakup as unknown as LineBreakup }));
  const taxable = lines.reduce((t, l) => t + l.b.taxable, 0);
  const gst = Number(order.gst);
  const date = (order.invoiceDate ?? order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

  return (
    <Document title={`Invoice ${order.invoiceNo}`} author={store.legalName || "Keshora Luxe"}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.brand}>KESHORA</Text>
            <Text style={s.sub}>L U X E</Text>
            <Text style={[s.muted, { marginTop: 6 }]}>{store.legalName || "Keshora Luxe"}</Text>
            {store.address ? <Text style={s.muted}>{store.address}</Text> : null}
            {store.state ? <Text style={s.muted}>State: {store.state} ({stateCode(store.state)})</Text> : null}
            {store.gstin ? <Text style={s.bold}>GSTIN: {store.gstin}</Text> : null}
            {store.bisLicence ? <Text style={s.muted}>BIS licence: {store.bisLicence}</Text> : null}
          </View>
          <View>
            <Text style={s.title}>TAX INVOICE</Text>
            <Text style={[s.right, { marginTop: 6 }]}>Invoice no: {order.invoiceNo}</Text>
            <Text style={s.right}>Invoice date: {date}</Text>
            <Text style={s.right}>Order no: {order.number}</Text>
            <Text style={s.right}>Payment: {order.paymentMethod === "COD" ? "Cash on delivery" : "Online (prepaid)"}</Text>
          </View>
        </View>

        <View style={[s.row, { gap: 10 }]}>
          <View style={s.box}>
            <Text style={s.label}>BILL TO / SHIP TO</Text>
            <Text style={s.bold}>{addr.name}</Text>
            <Text>{addr.line1}</Text>
            {addr.line2 ? <Text>{addr.line2}</Text> : null}
            <Text>
              {addr.city}, {addr.state} – {addr.pincode}
            </Text>
            <Text>Phone: {addr.phone}</Text>
            {order.billingGstin ? <Text style={s.bold}>GSTIN: {order.billingGstin}</Text> : null}
          </View>
          <View style={s.box}>
            <Text style={s.label}>PLACE OF SUPPLY</Text>
            <Text>
              {order.placeOfSupply} ({stateCode(order.placeOfSupply)})
            </Text>
            <Text style={[s.label, { marginTop: 8 }]}>TAX</Text>
            <Text>{intra ? `CGST ${(gstRate * 50).toFixed(2)}% + SGST ${(gstRate * 50).toFixed(2)}%` : `IGST ${(gstRate * 100).toFixed(2)}%`}</Text>
          </View>
        </View>

        {/* items */}
        <View style={{ marginTop: 14 }}>
          <View style={s.row}>
            {COLS.map((c) => (
              <Text key={c.key} style={[s.th, { width: c.w }, c.key !== "item" && c.key !== "hsn" ? s.right : {}]}>
                {c.label}
              </Text>
            ))}
          </View>
          {lines.map(({ item, b }) => (
            <View key={item.id} style={s.row} wrap={false}>
              <View style={[s.td, { width: COLS[0].w }]}>
                <Text style={s.bold}>{item.name}</Text>
                <Text style={s.muted}>
                  {item.sku} · {b.purity ? PURITY_LABEL[b.purity] : ""}
                  {b.huid ? ` · HUID ${b.huid}` : ""}
                </Text>
                {b.unit && b.unit.mode === "GOLD_RATE" ? (
                  <Text style={[s.muted, { fontSize: 7.5 }]}>
                    Metal {rs(b.unit.metal)} ({b.unit.netWeight} g @ {rs(b.unit.ratePerGram)}/g) · Making {rs(b.unit.making)}
                    {b.unit.stones ? ` · Stones ${rs(b.unit.stones)}` : ""}
                    {b.unit.other ? ` · Other ${rs(b.unit.other)}` : ""}
                  </Text>
                ) : null}
              </View>
              <Text style={[s.td, { width: COLS[1].w }]}>{HSN}</Text>
              <Text style={[s.td, s.right, { width: COLS[2].w }]}>
                {b.netWeight?.toFixed(3)} / {b.grossWeight?.toFixed(3)} g
              </Text>
              <Text style={[s.td, s.right, { width: COLS[3].w }]}>{item.quantity}</Text>
              <Text style={[s.td, s.right, { width: COLS[4].w }]}>{rs(b.subtotal + b.makingDiscount)}</Text>
              <Text style={[s.td, s.right, { width: COLS[5].w }]}>{b.makingDiscount + b.couponDiscount ? rs(b.makingDiscount + b.couponDiscount) : "—"}</Text>
              <Text style={[s.td, s.right, { width: COLS[6].w }]}>{rs(b.taxable)}</Text>
            </View>
          ))}
        </View>

        {/* totals */}
        <View style={[s.row, { marginTop: 12 }]}>
          <View style={{ flex: 1, paddingRight: 20 }}>
            <Text style={s.label}>AMOUNT IN WORDS</Text>
            <Text>{rupeesInWords(Number(order.total))}</Text>
            {order.giftWrap ? <Text style={[s.muted, { marginTop: 8 }]}>Gift wrapped{order.giftNote ? ` — “${order.giftNote}”` : ""}</Text> : null}
          </View>
          <View style={{ width: 200 }}>
            <View style={s.totalRow}>
              <Text>Taxable value</Text>
              <Text>{rs(taxable)}</Text>
            </View>
            {intra ? (
              <>
                <View style={s.totalRow}>
                  <Text>CGST {(gstRate * 50).toFixed(2)}%</Text>
                  <Text>{rs(gst / 2)}</Text>
                </View>
                <View style={s.totalRow}>
                  <Text>SGST {(gstRate * 50).toFixed(2)}%</Text>
                  <Text>{rs(gst / 2)}</Text>
                </View>
              </>
            ) : (
              <View style={s.totalRow}>
                <Text>IGST {(gstRate * 100).toFixed(2)}%</Text>
                <Text>{rs(gst)}</Text>
              </View>
            )}
            {snapshot.roundOff ? (
              <View style={s.totalRow}>
                <Text>Round off</Text>
                <Text>{rs(snapshot.roundOff)}</Text>
              </View>
            ) : null}
            <View style={s.totalRow}>
              <Text>Shipping (insured)</Text>
              <Text>Free</Text>
            </View>
            <View style={[s.totalRow, { borderTopWidth: 1.5, borderTopColor: C.gold, marginTop: 4, paddingTop: 5 }]}>
              <Text style={[s.bold, { color: C.maroon, fontSize: 11 }]}>Total</Text>
              <Text style={[s.bold, { color: C.maroon, fontSize: 11 }]}>{rs(Number(order.total))}</Text>
            </View>
          </View>
        </View>

        <View style={{ marginTop: 30, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <Text style={[s.muted, { fontSize: 7.5, width: 300 }]}>
            Prices are calculated at the metal rate on the order date shown above. All gold jewellery is BIS hallmarked. This is a computer-generated invoice.
          </Text>
          <View style={{ alignItems: "center" }}>
            <View style={{ width: 140, borderBottomWidth: 1, borderBottomColor: C.soft, marginBottom: 3, height: 28 }} />
            <Text style={s.muted}>Authorised signatory</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoice(order: OrderForInvoice, store: StoreSettings) {
  return renderToBuffer(<InvoiceDoc order={order} store={store} />);
}
