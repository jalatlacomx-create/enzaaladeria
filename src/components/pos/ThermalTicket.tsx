import React, { useRef, useState } from 'react';
import { 
  Printer, 
  Share2, 
  Check, 
  X, 
  Phone, 
  MessageSquare, 
  Download, 
  Copy, 
  AlertTriangle,
  QrCode,
  Sparkles,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { Order, Branch } from '../../types';
import { soundManager } from '../../services/audio';

interface ThermalTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
  branch: Branch;
}

export const ThermalTicketModal: React.FC<ThermalTicketModalProps> = ({
  isOpen,
  onClose,
  order,
  branch,
}) => {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [whatsAppPngSentNotice, setWhatsAppPngSentNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  // Generate ultra-clean WhatsApp text representation of the paper ticket
  const generateWhatsAppMessage = () => {
    const itemsText = order.items
      .map((it, idx) => {
        let text = `${idx + 1}. *${it.quantity}x ${it.name}* — $${it.price * it.quantity}`;
        if (it.details) text += `\n   ↳ _${it.details}_`;
        if (it.allergies && it.allergies.length > 0) {
          text += `\n   ⚠️ *ALERGIAS:* ${it.allergies.join(', ')}`;
        }
        if (it.allergyNotes) {
          text += `\n   ⚠️ *Detalle Alergia:* ${it.allergyNotes}`;
        }
        return text;
      })
      .join('\n\n');

    const addressText =
      order.deliveryType === 'domicilio' && order.customer.address
        ? `\n📍 *ENTREGA A DOMICILIO:*\n${order.customer.address.street}, ${order.customer.address.neighborhood}\nRef: ${order.customer.address.references || 'Sin referencias'}\nEnvío: $${order.deliveryFee}`
        : order.deliveryType === 'comer_aqui'
        ? `\n🍽️ *EN SUCURSAL:* Mesa #${order.tableNumber || '1'}`
        : `\n🛍️ *MODALIDAD:* Para Llevar en Mostrador`;

    const paymentText =
      order.payment.method === 'efectivo'
        ? `💵 *Efectivo:* Paga con $${order.payment.paidAmount || order.total} (Cambio: $${order.payment.change || 0})`
        : order.payment.method === 'spei'
        ? `📱 *SPEI Transferencia:* Ref ${order.payment.speiReference || 'EnZaaladeria'}`
        : `💳 *Tarjeta / Terminal*`;

    const allergiesSection = (order.allergies && order.allergies.length > 0) || order.allergyNotes
      ? `\n🚨 *ALERGIAS / RESTRICCIONES:* ${order.allergies?.join(', ') || ''} ${order.allergyNotes ? `(${order.allergyNotes})` : ''}\n`
      : '';

    const text = `🥗 *ENZAALADERIA OAXACA - TICKET DE COMPRA* 🥗
==================================
📄 *Folio:* ${order.folio}
🏬 *Sucursal:* ${branch.name}
📍 *Dirección:* ${branch.address}
📞 *Teléfono:* ${branch.phone}
🕒 *Fecha y Hora:* ${new Date(order.createdAt).toLocaleString('es-MX')}
👤 *Cliente:* ${order.customer.name}
📱 *Teléfono:* ${order.customer.phone}
==================================
*DETALLE DEL PEDIDO:*

${itemsText}
${allergiesSection}
==================================
*Subtotal:* $${order.subtotal} MXN
${order.deliveryFee > 0 ? `*Envío:* $${order.deliveryFee} MXN\n` : ''}${order.discount > 0 ? `*Descuento:* -$${order.discount} MXN\n` : ''}*TOTAL:* $${order.total} MXN
==================================
*MÉTODO DE PAGO:*
${paymentText}
${addressText}
${order.notes ? `\n📝 *Notas:* ${order.notes}` : ''}

🌿 _¡Gracias por elegir comer sano y fresco en Zaachila & Xoxocotlán, Oaxaca!_`;

    return text;
  };

  // AUTOMATIC PNG WHATSAPP SENDER
  const handleSendPngToWhatsApp = async () => {
    if (!ticketRef.current) return;
    setIsExporting(true);
    setWhatsAppPngSentNotice(null);

    try {
      // 1. Generate crisp high-resolution PNG of the paper ticket
      const dataUrl = await toPng(ticketRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const fileName = `Ticket-EnZaaladeria-${order.folio}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      const rawPhone = order.customer.phone.replace(/\D/g, '');
      const phone = rawPhone.length === 10 ? `52${rawPhone}` : rawPhone;
      const introText = `¡Hola ${order.customer.name.split(' ')[0]}! 🥗 Aquí tienes tu ticket digital de EnZaaladeria Oaxaca (Folio: ${order.folio}). ¡Muchas gracias por tu compra!`;
      const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(introText)}`;

      // 2. Try Native Web Share API with File (Mobile / Supported desktop browsers)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `Ticket EnZaaladeria ${order.folio}`,
            text: introText,
          });
          soundManager.playSuccessTone();
          setWhatsAppPngSentNotice('¡Ticket PNG compartido exitosamente a WhatsApp!');
          setTimeout(() => setWhatsAppPngSentNotice(null), 4000);
          return;
        } catch (shareErr: any) {
          if (shareErr.name !== 'AbortError') {
            console.warn('Share API error, fallbacking to clipboard + launcher:', shareErr);
          }
        }
      }

      // 3. Fallback: Copy PNG image directly to clipboard + open WhatsApp Web
      if (navigator.clipboard && (window as any).ClipboardItem) {
        try {
          await navigator.clipboard.write([
            new (window as any).ClipboardItem({ 'image/png': blob })
          ]);
          setCopiedImage(true);
        } catch (clipErr) {
          console.warn('Could not write image to clipboard:', clipErr);
        }
      }

      // Open WhatsApp chat
      window.open(waUrl, '_blank');
      soundManager.playSuccessTone();
      setWhatsAppPngSentNotice(`📸 ¡Imagen del Ticket PNG generada y copiada al portapapeles! Se abrió el chat de WhatsApp. En el chat solo presiona Ctrl + V (Pegar) para enviar la imagen.`);
      setTimeout(() => setWhatsAppPngSentNotice(null), 8000);

    } catch (err) {
      console.error('Error in handleSendPngToWhatsApp:', err);
      // If error occurs, at least open WhatsApp with text
      const rawPhone = order.customer.phone.replace(/\D/g, '');
      const phone = rawPhone.length === 10 ? `52${rawPhone}` : rawPhone;
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(generateWhatsAppMessage())}`, '_blank');
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenWhatsApp = () => {
    const rawPhone = order.customer.phone.replace(/\D/g, '');
    const phone = rawPhone.length === 10 ? `52${rawPhone}` : rawPhone;
    const encoded = encodeURIComponent(generateWhatsAppMessage());
    const url = `https://wa.me/${phone}?text=${encoded}`;
    window.open(url, '_blank');
    soundManager.playSuccessTone();
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(generateWhatsAppMessage());
    setCopiedText(true);
    soundManager.playSuccessTone();
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Download exact visual paper ticket as PNG image
  const handleDownloadTicketImage = async () => {
    if (!ticketRef.current) return;
    try {
      setIsExporting(true);
      const dataUrl = await toPng(ticketRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `Ticket-EnZaaladeria-${order.folio}.png`;
      link.href = dataUrl;
      link.click();
      setDownloadSuccess(true);
      soundManager.playSuccessTone();
      setTimeout(() => setDownloadSuccess(false), 2500);
    } catch (err) {
      console.error('Error exporting ticket image:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Copy PNG image to clipboard for instant paste into WhatsApp Web / Desktop
  const handleCopyTicketImage = async () => {
    if (!ticketRef.current) return;
    try {
      setIsExporting(true);
      const dataUrl = await toPng(ticketRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      
      if (navigator.clipboard && (window as any).ClipboardItem) {
        await navigator.clipboard.write([
          new (window as any).ClipboardItem({ 'image/png': blob })
        ]);
        setCopiedImage(true);
        soundManager.playSuccessTone();
        setTimeout(() => setCopiedImage(false), 2500);
      } else {
        // Fallback to text copy
        handleCopyText();
      }
    } catch (err) {
      console.error('Error copying ticket image:', err);
      handleCopyText();
    } finally {
      setIsExporting(false);
    }
  };

  // Check if order or items have allergies
  const hasAllergies = 
    (order.allergies && order.allergies.length > 0) || 
    Boolean(order.allergyNotes) ||
    order.items.some((it) => (it.allergies && it.allergies.length > 0) || it.allergyNotes);

  const orderAllergiesList = [
    ...(order.allergies || []),
    ...order.items.flatMap((it) => it.allergies || [])
  ].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div id="thermal-ticket-modal" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
        
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-800/90 border-b border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Ticket de Papel Térmico Digital
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                  Folio: {order.folio}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Envía el ticket tal cual a tu cliente por WhatsApp o descarga la imagen de papel
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Center Paper Ticket on Dark Wooden/Stone Countertop Background */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex justify-center items-start bg-radial from-slate-800 via-slate-900 to-stone-950">
          
          {/* REALISTIC THERMAL PAPER RECEIPT */}
          <div className="relative group max-w-[360px] w-full">
            
            {/* Top Jagged / Perforated Paper Edge */}
            <div className="w-full h-3 overflow-hidden flex relative z-10">
              <svg viewBox="0 0 360 12" preserveAspectRatio="none" className="w-full h-3 fill-stone-50 drop-shadow-sm">
                <path d="M0,12 L0,4 L10,12 L20,4 L30,12 L40,4 L50,12 L60,4 L70,12 L80,4 L90,12 L100,4 L110,12 L120,4 L130,12 L140,4 L150,12 L160,4 L170,12 L180,4 L190,12 L200,4 L210,12 L220,4 L230,12 L240,4 L250,12 L260,4 L270,12 L280,4 L290,12 L300,4 L310,12 L320,4 L330,12 L340,4 L350,12 L360,4 L360,12 Z" />
              </svg>
            </div>

            {/* Paper Ticket Canvas Area (Target for screenshot & print) */}
            <div
              ref={ticketRef}
              id="printable-paper-ticket"
              className="w-full bg-[#fbfbfa] text-stone-900 px-6 py-5 shadow-2xl font-mono text-xs leading-relaxed select-text border-x border-stone-200"
              style={{
                filter: 'contrast(1.02)',
                boxShadow: '0 20px 35px -10px rgba(0,0,0,0.4), 0 0 10px rgba(0,0,0,0.1)',
              }}
            >
              
              {/* Header / Logo */}
              <div className="text-center pb-3 border-b-2 border-dashed border-stone-400 space-y-1">
                <div className="inline-block text-2xl mb-0.5">🥗</div>
                <div className="text-base font-black tracking-wider text-stone-950 uppercase">
                  ENZAALADERIA
                </div>
                <div className="text-[10px] font-bold tracking-widest uppercase text-stone-600">
                  HEALTHY BOWLS & SALADS OAXACA
                </div>
                <div className="text-[11px] font-semibold text-stone-800 mt-1">
                  Sucursal: {branch.name}
                </div>
                <div className="text-[9px] text-stone-600 leading-tight">
                  {branch.address}
                </div>
                <div className="text-[10px] font-bold text-stone-700">
                  Tel: {branch.phone}
                </div>
              </div>

              {/* Order Metadata */}
              <div className="py-2.5 border-b border-dashed border-stone-400 text-[10px] space-y-1 text-stone-700">
                <div className="flex justify-between font-black text-stone-950 text-xs">
                  <span>FOLIO: {order.folio}</span>
                  <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>FECHA: {new Date(order.createdAt).toLocaleDateString('es-MX')}</span>
                  <span className="uppercase text-emerald-900 bg-emerald-100 px-1.5 py-0.5 rounded font-black">
                    {order.deliveryType === 'domicilio' ? '🛵 DOMICILIO' : order.deliveryType === 'para_llevar' ? '🛍️ PARA LLEVAR' : `🍽️ MESA #${order.tableNumber || '1'}`}
                  </span>
                </div>
                <div className="pt-1">
                  <span className="font-bold text-stone-900">CLIENTE:</span> {order.customer.name}
                </div>
                <div>
                  <span className="font-bold text-stone-900">TELÉFONO:</span> {order.customer.phone}
                </div>
              </div>

              {/* Delivery Address Block if Applicable */}
              {order.deliveryType === 'domicilio' && order.customer.address && (
                <div className="my-2 p-2 bg-stone-100/90 rounded border border-stone-300 text-[9px] text-stone-800 space-y-0.5">
                  <div className="font-black text-stone-950 flex items-center gap-1">
                    <span>📍 DIRECCIÓN DE ENTREGA:</span>
                  </div>
                  <div className="font-bold">{order.customer.address.street}</div>
                  <div>Col. {order.customer.address.neighborhood}</div>
                  {order.customer.address.references && (
                    <div className="italic text-stone-600 pt-0.5">
                      Ref: {order.customer.address.references}
                    </div>
                  )}
                  {order.deliveryInfo?.estimatedMinutes && (
                    <div className="font-bold text-emerald-800 pt-0.5">
                      Tiempo estimado: ~{order.deliveryInfo.estimatedMinutes} mins
                    </div>
                  )}
                </div>
              )}

              {/* CRITICAL: Allergies & Dietary Warning Box on Ticket */}
              {hasAllergies && (
                <div className="my-2.5 p-2.5 bg-rose-50 border-2 border-dashed border-rose-500 rounded text-[10px] text-rose-950">
                  <div className="font-black uppercase tracking-wider text-rose-700 flex items-center gap-1 border-b border-rose-200 pb-1 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                    <span>⚠️ ALERGIAS / RESTRICCIONES:</span>
                  </div>
                  {orderAllergiesList.length > 0 && (
                    <div className="font-black text-rose-900 flex flex-wrap gap-1">
                      {orderAllergiesList.map((a, i) => (
                        <span key={i} className="bg-rose-200/80 px-1.5 py-0.5 rounded text-[9px]">
                          • {a}
                        </span>
                      ))}
                    </div>
                  )}
                  {(order.allergyNotes || order.items.some(i => i.allergyNotes)) && (
                    <div className="text-[9px] italic mt-1 font-semibold text-rose-800">
                      Detalle: {order.allergyNotes || order.items.map(i => i.allergyNotes).filter(Boolean).join(' | ')}
                    </div>
                  )}
                </div>
              )}

              {/* Items Breakdown Table */}
              <div className="py-2.5 border-b-2 border-dashed border-stone-400">
                <div className="text-[9px] font-black uppercase text-stone-500 border-b border-stone-300 pb-1 mb-2 flex justify-between">
                  <span>CANT / DESCRIPCIÓN</span>
                  <span>IMPORTE</span>
                </div>

                <div className="space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between font-black text-[11px] text-stone-950">
                        <span className="pr-2">{item.quantity}x {item.name}</span>
                        <span className="font-bold shrink-0">${item.price * item.quantity}</span>
                      </div>
                      
                      {item.details && (
                        <div className="text-[9px] text-stone-600 pl-2 leading-tight">
                          {item.details}
                        </div>
                      )}

                      {/* Item level allergy tag */}
                      {item.allergies && item.allergies.length > 0 && (
                        <div className="text-[8px] font-bold text-rose-700 pl-2">
                          ⚠️ Alergias: {item.allergies.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals Calculation */}
              <div className="py-2.5 border-b-2 border-dashed border-stone-400 text-xs space-y-1 text-stone-800 font-bold">
                <div className="flex justify-between">
                  <span>SUBTOTAL:</span>
                  <span>${order.subtotal}.00</span>
                </div>

                {order.deliveryFee > 0 && (
                  <div className="flex justify-between text-stone-700">
                    <span>ENVÍO A DOMICILIO:</span>
                    <span>${order.deliveryFee}.00</span>
                  </div>
                )}

                {order.discount > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>DESCUENTO:</span>
                    <span>-${order.discount}.00</span>
                  </div>
                )}

                <div className="flex justify-between text-base font-black pt-1.5 border-t border-stone-300 text-stone-950">
                  <span>TOTAL A PAGAR:</span>
                  <span>${order.total}.00 MXN</span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="py-2 border-b border-dashed border-stone-400 text-[10px] space-y-0.5 text-stone-700">
                <div className="flex justify-between">
                  <span className="font-bold">FORMA DE PAGO:</span>
                  <span className="font-black uppercase text-stone-950">{order.payment.method}</span>
                </div>
                {order.payment.method === 'efectivo' && order.payment.paidAmount && (
                  <>
                    <div className="flex justify-between">
                      <span>PAGO CON:</span>
                      <span>${order.payment.paidAmount}.00</span>
                    </div>
                    <div className="flex justify-between font-black text-stone-950">
                      <span>CAMBIO:</span>
                      <span>${order.payment.change || 0}.00</span>
                    </div>
                  </>
                )}
                {order.payment.speiReference && (
                  <div className="flex justify-between">
                    <span>REF SPEI:</span>
                    <span className="font-mono font-bold text-stone-900">{order.payment.speiReference}</span>
                  </div>
                )}
                <div className="flex justify-between text-[9px] text-stone-500 pt-0.5">
                  <span>ESTADO:</span>
                  <span className="font-bold uppercase text-emerald-800">{order.payment.status}</span>
                </div>
              </div>

              {/* Notes */}
              {order.notes && (
                <div className="my-2 p-2 bg-amber-50 rounded border border-amber-200 text-[9px] text-amber-900">
                  <span className="font-black">NOTA CLIENTE:</span> {order.notes}
                </div>
              )}

              {/* Barcode / QR Simulation & Thank You */}
              <div className="text-center pt-3 space-y-1.5">
                <div className="font-mono text-[9px] tracking-widest text-stone-400 select-none font-bold">
                  ||| | ||||| || |||||| |||| | ||||| ||| |||
                </div>
                <div className="text-[10px] font-black text-stone-950 uppercase tracking-wide">
                  ¡GRACIAS POR TU COMPRA!
                </div>
                <div className="text-[8px] text-stone-500">
                  Comprobante digital sin validez fiscal • EnZaaladeria
                </div>
                <div className="text-[8px] text-stone-400 font-bold">
                  Zaachila • Xoxocotlán • Oaxaca
                </div>
              </div>

            </div>

            {/* Bottom Jagged / Perforated Paper Edge */}
            <div className="w-full h-3 overflow-hidden flex relative z-10">
              <svg viewBox="0 0 360 12" preserveAspectRatio="none" className="w-full h-3 fill-stone-50 drop-shadow-sm rotate-180">
                <path d="M0,12 L0,4 L10,12 L20,4 L30,12 L40,4 L50,12 L60,4 L70,12 L80,4 L90,12 L100,4 L110,12 L120,4 L130,12 L140,4 L150,12 L160,4 L170,12 L180,4 L190,12 L200,4 L210,12 L220,4 L230,12 L240,4 L250,12 L260,4 L270,12 L280,4 L290,12 L300,4 L310,12 L320,4 L330,12 L340,4 L350,12 L360,4 L360,12 Z" />
              </svg>
            </div>

          </div>

        </div>

        {/* Notice Toast Banner for WhatsApp PNG auto send / copy */}
        {whatsAppPngSentNotice && (
          <div className="bg-emerald-500 text-slate-950 font-bold px-4 py-2.5 text-xs flex items-center justify-between gap-2 shadow-md animate-fade-in">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-950 shrink-0" />
              <span>{whatsAppPngSentNotice}</span>
            </div>
            <button
              onClick={() => setWhatsAppPngSentNotice(null)}
              className="text-emerald-950 hover:bg-emerald-600/30 p-1 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Modal Action Buttons Footer */}
        <div className="p-4 bg-slate-800 border-t border-slate-700 flex flex-wrap gap-2.5 items-center justify-between">
          
          {/* Left Action: Copy text or Copy image */}
          <div className="flex gap-2">
            <button
              onClick={handleCopyText}
              title="Copiar texto del ticket"
              className="px-3 py-2 rounded-xl text-xs font-bold text-slate-300 bg-slate-700/80 hover:bg-slate-700 hover:text-white border border-slate-600 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedText ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedText ? '¡Texto Copiado!' : 'Copiar Texto'}</span>
            </button>

            <button
              onClick={handleCopyTicketImage}
              disabled={isExporting}
              title="Copiar imagen del ticket para pegar en WhatsApp"
              className="px-3 py-2 rounded-xl text-xs font-bold text-slate-300 bg-slate-700/80 hover:bg-slate-700 hover:text-white border border-slate-600 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedImage ? <Check className="w-4 h-4 text-emerald-400" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
              <span>{copiedImage ? '¡Imagen Copiada!' : 'Copiar PNG'}</span>
            </button>
          </div>

          {/* Right Actions: Download Image & Automatic WhatsApp PNG & Print */}
          <div className="flex gap-2 flex-1 sm:flex-initial justify-end">
            
            <button
              onClick={handleDownloadTicketImage}
              disabled={isExporting}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-200 bg-slate-700 hover:bg-slate-600 border border-slate-600 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              {downloadSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">¡Descargado!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Descargar PNG</span>
                </>
              )}
            </button>

            {/* AUTOMATIC PNG WHATSAPP BUTTON */}
            <button
              id="send-ticket-png-whatsapp-btn"
              onClick={handleSendPngToWhatsApp}
              disabled={isExporting}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md flex items-center gap-1.5 transition-all cursor-pointer ring-2 ring-emerald-400/40 animate-pulse hover:animate-none disabled:opacity-50"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isExporting ? 'Generando PNG...' : '📲 Enviar PNG a WhatsApp'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-stone-950 bg-amber-400 hover:bg-amber-300 shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir (80mm)</span>
            </button>

          </div>

        </div>

      </div>
    </div>
  );
};
