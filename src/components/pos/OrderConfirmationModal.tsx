import React, { useState, useMemo } from 'react';
import { 
  X, 
  MessageSquare, 
  Share2, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldAlert, 
  DollarSign, 
  User, 
  MapPin, 
  ShoppingBag, 
  Phone, 
  Sparkles, 
  ArrowRight,
  AlertTriangle,
  Receipt
} from 'lucide-react';
import { OrderItem, Customer, CustomerAddress, Branch, DeliveryType } from '../../types';
import { soundManager } from '../../services/audio';

interface OrderConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: OrderItem[];
  branch: Branch;
  customer: Customer | null;
  deliveryAddress: CustomerAddress | null;
  deliveryType?: DeliveryType;
  deliveryFee?: number;
  discountAmount?: number;
  tableNumber?: string;
  orderAllergies: string[];
  orderAllergyNotes: string;
  orderNotes?: string;
  onProceedToCheckout?: () => void;
}

export const OrderConfirmationModal: React.FC<OrderConfirmationModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  branch,
  customer,
  deliveryAddress,
  deliveryType = 'domicilio',
  deliveryFee = 0,
  discountAmount = 0,
  tableNumber = '1',
  orderAllergies = [],
  orderAllergyNotes = '',
  orderNotes = '',
  onProceedToCheckout,
}) => {
  const [copied, setCopied] = useState(false);
  const [customGreeting, setCustomGreeting] = useState('');
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const [manualMessage, setManualMessage] = useState('');

  // Combine order-level and item-level allergies
  const allCartAllergies = useMemo(() => {
    const fromItems = cartItems.flatMap((it) => it.allergies || []);
    return [...orderAllergies, ...fromItems].filter((v, i, a) => a.indexOf(v) === i);
  }, [orderAllergies, cartItems]);

  const subtotal = useMemo(() => {
    return cartItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
  }, [cartItems]);

  const effectiveDeliveryFee = deliveryType === 'domicilio' ? deliveryFee : 0;
  const total = Math.max(0, subtotal + effectiveDeliveryFee - discountAmount);

  // Generate WhatsApp formatted text
  const defaultGeneratedMessage = useMemo(() => {
    const clientName = customer?.name || 'Cliente';
    const cleanPhone = customer?.phone || 'Sin registrar';

    const itemsText = cartItems
      .map((it, idx) => {
        let text = `${idx + 1}. *${it.quantity}x ${it.name}* — $${it.price * it.quantity} MXN`;
        if (it.details) {
          text += `\n   ↳ _${it.details}_`;
        }
        if (it.allergies && it.allergies.length > 0) {
          text += `\n   ⚠️ *Alergias en producto:* ${it.allergies.join(', ')}`;
        }
        if (it.allergyNotes) {
          text += `\n   ⚠️ *Indicación:* ${it.allergyNotes}`;
        }
        return text;
      })
      .join('\n\n');

    let deliveryText = '';
    if (deliveryType === 'domicilio') {
      const addr = deliveryAddress || customer?.addresses?.[0];
      deliveryText = `📍 *ENTREGA A DOMICILIO:*
• Dirección: ${addr ? `${addr.street}, ${addr.neighborhood}` : 'Por confirmar en mapa'}
• Referencias: ${addr?.references ? addr.references : 'Sin referencias'}
• Costo de Envío: $${effectiveDeliveryFee} MXN`;
    } else if (deliveryType === 'para_llevar') {
      deliveryText = `🛍️ *MODALIDAD:* Para Llevar (Recoger en mostrador de Sucursal ${branch.name})`;
    } else {
      deliveryText = `🍽️ *MODALIDAD:* Comer Aquí (Mesa #${tableNumber})`;
    }

    // Explicit Allergies Section
    let allergiesText = '';
    if (allCartAllergies.length > 0 || orderAllergyNotes) {
      allergiesText = `\n🚨 *ALERGIAS & RESTRICCIONES ALIMENTARIAS (IMPORTANTE):*
⚠️ *Alergias declaradas:* ${allCartAllergies.join(', ')}
${orderAllergyNotes ? `📝 *Protocolo de cocina:* ${orderAllergyNotes}\n` : ''}*(Por favor confírmanos si estas restricciones son correctas para activar el protocolo de inocuidad en cocina).*
`;
    } else {
      allergiesText = `\n⚠️ *ALERGIAS:* Ninguna declarada. *(Si tienes alguna alergia a nueces, lácteos, gluten, etc., ¡avísanos de inmediato!).*\n`;
    }

    const message = `🥗 *ENZAALADERIA OAXACA - CONFIRMACIÓN DE PEDIDO* 🥗
==================================
¡Hola *${clientName}*! 👋
Por favor revisa y confirma los datos y costo de tu pedido antes de prepararlo:

🏬 *Sucursal:* ${branch.name}
📞 *Atención:* ${branch.phone}
👤 *Cliente:* ${clientName} (${cleanPhone})
${deliveryText}
==================================
*DETALLE DE TU PEDIDO:*

${itemsText}
${allergiesText}
==================================
*Subtotal:* $${subtotal} MXN
${effectiveDeliveryFee > 0 ? `*Costo de Envío:* $${effectiveDeliveryFee} MXN\n` : ''}${discountAmount > 0 ? `*Descuento:* -$${discountAmount} MXN\n` : ''}*TOTAL A PAGAR:* *$${total} MXN*
==================================
💳 *Formas de Pago Aceptadas:*
• 💵 Efectivo al recibir o pagar
• 📱 Transferencia SPEI (BBVA: 012 610 0154892301 84)
• 💳 Tarjeta de débito/crédito

${orderNotes ? `📝 *Notas adicionales:* ${orderNotes}\n` : ''}
📲 *¿Todo es correcto?* Responde con un *SÍ* o cualquier corrección para iniciar tu preparación de inmediato. 🌿`;

    return message;
  }, [
    cartItems,
    customer,
    branch,
    deliveryType,
    deliveryAddress,
    effectiveDeliveryFee,
    discountAmount,
    tableNumber,
    allCartAllergies,
    orderAllergyNotes,
    orderNotes,
    subtotal,
    total,
  ]);

  const finalMessage = isEditingMessage ? manualMessage : defaultGeneratedMessage;

  // Copy to clipboard
  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(finalMessage);
      setCopied(true);
      soundManager.playSuccessTone();
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.warn('Failed to copy text', err);
    }
  };

  // Launch WhatsApp with prefilled message
  const handleLaunchWhatsApp = () => {
    const rawPhone = customer?.phone?.replace(/\D/g, '') || '';
    const phoneParam = rawPhone.length === 10 ? `52${rawPhone}` : rawPhone;
    const url = `https://wa.me/${phoneParam}?text=${encodeURIComponent(finalMessage)}`;
    soundManager.playSuccessTone();
    window.open(url, '_blank');
  };

  if (!isOpen) return null;

  return (
    <div 
      id="order-confirmation-modal" 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
    >
      <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-emerald-200">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <span>Enviar Confirmación de Pedido al Cliente</span>
                <span className="bg-emerald-500/30 text-emerald-100 text-[10px] px-2 py-0.5 rounded-full font-mono">
                  WhatsApp
                </span>
              </h3>
              <p className="text-[11px] text-emerald-100/80">
                Verifica productos, costo total y restricciones de alergia antes de mandar a cocina
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Customer Summary Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                👤
              </div>
              <div>
                <p className="font-bold text-slate-900 text-xs">
                  {customer ? customer.name : 'Cliente de Mostrador'}
                </p>
                <p className="text-[11px] text-emerald-700 font-mono font-semibold flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  {customer?.phone || 'Sin número registrado'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total a Confirmar:</span>
              <span className="text-base font-black text-emerald-700 font-mono">
                ${total}.00 MXN
              </span>
            </div>
          </div>

          {/* Allergies Highlight Card */}
          {allCartAllergies.length > 0 || orderAllergyNotes ? (
            <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-3 space-y-1 text-rose-950 animate-pulse">
              <div className="flex items-center gap-1.5 font-bold text-xs text-rose-800">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>⚠️ ALERGIAS ESPECIFICADAS EN EL MENSAJE:</span>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {allCartAllergies.map((alg) => (
                  <span
                    key={alg}
                    className="bg-rose-200 text-rose-950 font-bold px-2 py-0.5 rounded text-[10px] border border-rose-400"
                  >
                    🚨 {alg}
                  </span>
                ))}
              </div>
              {orderAllergyNotes && (
                <p className="text-[11px] text-rose-900 italic pt-1">
                  Protocolo: {orderAllergyNotes}
                </p>
              )}
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between text-xs text-emerald-900">
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Sin alergias declaradas (se incluye recordatorio de inocuidad en el mensaje).
              </span>
            </div>
          )}

          {/* WhatsApp Message Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-emerald-600" />
                Mensaje de Confirmación Listo para Enviar
              </label>

              <button
                type="button"
                onClick={() => {
                  if (!isEditingMessage) {
                    setManualMessage(defaultGeneratedMessage);
                  }
                  setIsEditingMessage(!isEditingMessage);
                }}
                className="text-[11px] text-emerald-700 hover:text-emerald-900 font-semibold underline cursor-pointer"
              >
                {isEditingMessage ? 'Restablecer automático' : '✏️ Editar texto'}
              </button>
            </div>

            {isEditingMessage ? (
              <textarea
                rows={11}
                value={manualMessage}
                onChange={(e) => setManualMessage(e.target.value)}
                className="w-full bg-white border border-emerald-400 rounded-xl p-3 font-mono text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
              />
            ) : (
              <div className="bg-[#eef7f2] border border-emerald-200 rounded-xl p-3.5 font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-60 overflow-y-auto shadow-inner leading-relaxed select-all">
                {defaultGeneratedMessage}
              </div>
            )}
          </div>

        </div>

        {/* Modal Actions Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>Copiar Mensaje</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleLaunchWhatsApp}
              disabled={!customer?.phone}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title={customer?.phone ? 'Abrir chat de WhatsApp con este mensaje' : 'Se requiere número telefónico'}
            >
              <Share2 className="w-4 h-4" />
              <span>📲 Enviar por WhatsApp</span>
            </button>
          </div>

          {onProceedToCheckout && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-black text-white flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer"
            >
              <span>Continuar a Cobrar y Enviar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

        </div>

      </div>
    </div>
  );
};
