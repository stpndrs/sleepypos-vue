<script setup>
import { ref, reactive, computed, watch } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  orderData: {
    type: Object,
    default: () => null
  },
  submitting: {
    type: Boolean,
    default: false
  },
  serverError: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close', 'confirm'])

const quantity = ref(1)
const customerName = ref('')
const customerPhone = ref('')
const notes = ref('')

const errors = reactive({
  productId: '',
  quantity: '',
  name: '',
  phone: '',
  notes: ''
})

const clearErrors = () => {
  errors.productId = ''
  errors.quantity = ''
  errors.name = ''
  errors.phone = ''
  errors.notes = ''
}

watch(
  () => [props.show, props.orderData],
  ([isOpen, newData]) => {
    if (isOpen && newData) {
      const parsedQty = Number(newData.quantity)
      quantity.value = Number.isInteger(parsedQty) && parsedQty >= 1 ? parsedQty : 1
      customerName.value = ''
      customerPhone.value = ''
      notes.value = ''
      clearErrors()
    }
  },
  { immediate: true }
)

const increment = () => {
  const current = Number(quantity.value)
  quantity.value = Number.isInteger(current) && current >= 1 ? current + 1 : 1
  errors.quantity = ''
}

const decrement = () => {
  const current = Number(quantity.value)
  quantity.value = Number.isInteger(current) && current > 1 ? current - 1 : 1
  errors.quantity = ''
}

const basePriceNumeric = computed(() => {
  if (!props.orderData) return 0
  if (
    typeof props.orderData.priceNumeric === 'number' &&
    Number.isFinite(props.orderData.priceNumeric)
  ) {
    return props.orderData.priceNumeric
  }
  const numericString = String(props.orderData.price ?? '').replace(/[^0-9]/g, '')
  return Number(numericString) || 0
})

const estimatedTotal = computed(() => {
  const qty = Number(quantity.value)
  return basePriceNumeric.value * (Number.isInteger(qty) && qty >= 1 ? qty : 0)
})

const formattedTotal = computed(() => {
  return 'Rp ' + estimatedTotal.value.toLocaleString('id-ID')
})

const resolvedProductId = computed(() => {
  return String(props.orderData?.productId ?? props.orderData?.id ?? '').trim()
})

const validateField = (field) => {
  if (field === 'productId') {
    errors.productId = resolvedProductId.value ? '' : 'Produk wajib dipilih'
    return !errors.productId
  }

  if (field === 'quantity') {
    const qty = Number(quantity.value)
    errors.quantity =
      Number.isInteger(qty) && qty >= 1
        ? ''
        : 'Quantity harus berupa angka bulat minimal 1'
    return !errors.quantity
  }

  if (field === 'name') {
    const val = customerName.value.trim()
    if (!val) {
      errors.name = 'Mohon isi ini terlebih dahulu'
    } else if (val.length > 100) {
      errors.name = 'Nama maksimal 100 karakter'
    } else {
      errors.name = ''
    }
    return !errors.name
  }

  if (field === 'phone') {
    const val = customerPhone.value.trim()
    if (!val) {
      errors.phone = 'Mohon isi ini terlebih dahulu'
    } else if (!/^\d+$/.test(val)) {
      errors.phone = 'Harus kirim angka'
    } else if (val.length > 20) {
      errors.phone = 'Nomor telepon maksimal 20 digit'
    } else {
      errors.phone = ''
    }
    return !errors.phone
  }

  if (field === 'notes') {
    const val = notes.value.trim()
    errors.notes = val.length > 500 ? 'Catatan maksimal 500 karakter' : ''
    return !errors.notes
  }

  return true
}

const validateAll = () => {
  const isProductValid = validateField('productId')
  const isQtyValid = validateField('quantity')
  const isNameValid = validateField('name')
  const isPhoneValid = validateField('phone')
  const isNotesValid = validateField('notes')

  return isProductValid && isQtyValid && isNameValid && isPhoneValid && isNotesValid
}

const handleClose = () => {
  if (props.submitting) return
  emit('close')
}

const handleSubmit = () => {
  if (props.submitting) return
  if (!validateAll()) return

  const trimmedNotes = notes.value.trim()

  emit('confirm', {
    ...props.orderData,
    id: resolvedProductId.value,
    productId: resolvedProductId.value,
    quantity: Number(quantity.value),
    totalPrice: estimatedTotal.value,
    customerInfo: {
      name: customerName.value.trim(),
      phone: customerPhone.value.trim(),
      ...(trimmedNotes ? { notes: trimmedNotes } : {})
    }
  })
}
</script>

<template>
  <div v-if="show" class="modal-overlay" @click.self="handleClose">
    <div class="modal-container">
      <div class="modal-header">
        <div class="header-text">
          <span class="subtitle">ALMOST YOURS</span>
          <h2 class="title">Detail Pre-Order</h2>
        </div>
        <button type="button" class="close-btn" :disabled="submitting" @click="handleClose">
          &times;
        </button>
      </div>

      <hr class="divider" />

      <form class="modal-form" novalidate @submit.prevent="handleSubmit">
        <div class="modal-body" v-if="orderData">
          <div class="dish-card">
            <div class="dish-img-wrapper">
              <img
                v-if="orderData.image"
                :src="orderData.image"
                :alt="orderData.title"
                class="dish-img"
              />
              <div v-else class="dish-placeholder"></div>
            </div>
            <div class="dish-info">
              <span class="dish-subtitle">SELECTED DISH</span>
              <h3 class="dish-title">{{ orderData.title }}</h3>
              <p class="dish-price">{{ orderData.price }}</p>
            </div>
          </div>

          <span v-if="errors.productId" class="error-text">{{ errors.productId }}</span>

          <div class="calculator-card">
            <div class="calc-left">
              <span class="calc-label">QUANTITY</span>
              <div class="qty-control">
                <button
                  type="button"
                  class="qty-btn"
                  :disabled="quantity <= 1 || submitting"
                  @click="decrement"
                >
                  -
                </button>
                <span class="qty-value">{{ quantity }}</span>
                <button type="button" class="qty-btn" :disabled="submitting" @click="increment">
                  +
                </button>
              </div>
              <span v-if="errors.quantity" class="error-text">{{ errors.quantity }}</span>
            </div>
            <div class="calc-right">
              <span class="calc-label text-right">ESTIMATED TOTAL</span>
              <h2 class="total-price">{{ formattedTotal }}</h2>
            </div>
          </div>

          <div class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="preorder-name">Nama Lengkap</label>
                <input
                  id="preorder-name"
                  v-model="customerName"
                  type="text"
                  maxlength="100"
                  placeholder="Tuliskan nama Anda..."
                  :class="{ 'input-error': errors.name }"
                  :disabled="submitting"
                  @input="validateField('name')"
                />
                <span v-if="errors.name" class="error-text">{{ errors.name }}</span>
              </div>

              <div class="form-group">
                <label for="preorder-phone">Nomor WhatsApp / Telepon</label>
                <input
                  id="preorder-phone"
                  v-model="customerPhone"
                  type="text"
                  inputmode="numeric"
                  maxlength="20"
                  placeholder="Contoh: 081234567890"
                  :class="{ 'input-error': errors.phone }"
                  :disabled="submitting"
                  @input="validateField('phone')"
                />
                <span v-if="errors.phone" class="error-text">{{ errors.phone }}</span>
              </div>
            </div>

            <div class="form-group">
              <div class="label-row">
                <label for="preorder-notes">Catatan Tambahan (Opsional)</label>
                <span class="char-count">{{ notes.length }}/500</span>
              </div>
              <textarea
                id="preorder-notes"
                v-model="notes"
                maxlength="500"
                placeholder="Contoh: Less sugar / Tanpa es / Catatan pengiriman"
                :class="{ 'input-error': errors.notes }"
                :disabled="submitting"
                @input="validateField('notes')"
              ></textarea>
              <span v-if="errors.notes" class="error-text">{{ errors.notes }}</span>
            </div>
          </div>

          <div v-if="serverError" class="server-error" role="alert">
            {{ serverError }}
          </div>
        </div>

        <div class="modal-footer">
          <button type="submit" class="submit-btn" :disabled="submitting">
            <template v-if="submitting">Mengirim pesanan...</template>
            <template v-else>
              Kirim Pesanan Pre-Order <span class="dot-separator">•</span> {{ formattedTotal }}
            </template>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap');

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(30, 30, 30, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  padding: 20px;
  box-sizing: border-box;
}

.modal-container {
  background-color: #F9F6F0;
  width: 100%;
  max-width: 550px;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  max-height: 95vh;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.modal-form {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 30px 30px 20px 30px;
}

.subtitle {
  font-size: 10px;
  font-weight: 700;
  color: #D37435;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  display: block;
  margin-bottom: 6px;
}

.title {
  font-family: 'Playfair Display', serif;
  font-size: 32px;
  font-weight: 500;
  color: #17201D;
  margin: 0;
  line-height: 1.2;
}

.close-btn {
  background: transparent;
  border: 1px solid #E2DDD5;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 20px;
  color: #17201D;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover:not(:disabled) {
  background-color: #EAE5DD;
}

.close-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.divider {
  border: none;
  border-top: 1px solid #EAE5DD;
  margin: 0;
}

.modal-body {
  padding: 24px 30px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* DISH CARD */
.dish-card {
  background-color: #EFE9DE;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  gap: 16px;
  align-items: center;
}

.dish-img-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 12px;
  overflow: hidden;
  background-color: #D6D1C7;
  flex-shrink: 0;
}

.dish-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dish-placeholder {
  width: 100%;
  height: 100%;
  background-color: #D6D1C7;
}

.dish-info {
  display: flex;
  flex-direction: column;
}

.dish-subtitle {
  font-size: 10px;
  font-weight: 700;
  color: #D37435;
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.dish-title {
  font-family: 'Playfair Display', serif;
  font-size: 18px;
  font-weight: 500;
  color: #17201D;
  margin: 0 0 6px 0;
}

.dish-price {
  font-size: 14px;
  color: #717D84;
  margin: 0;
}

.calculator-card {
  border: 1px solid #EAE5DD;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.calc-label {
  font-size: 10px;
  font-weight: 700;
  color: #717D84;
  letter-spacing: 1px;
  margin-bottom: 12px;
  display: block;
}

.text-right {
  text-align: right;
}

.qty-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #FFFFFF;
  border: 1px solid #EAE5DD;
  border-radius: 999px;
  padding: 8px 16px;
  width: 110px;
  box-sizing: border-box;
}

.qty-btn {
  background: none;
  border: none;
  font-size: 18px;
  font-weight: 500;
  color: #17201D;
  cursor: pointer;
  padding: 0;
}

.qty-btn:disabled {
  color: #CFCFCF;
  cursor: not-allowed;
}

.qty-value {
  font-size: 14px;
  font-weight: 600;
  color: #17201D;
}

.total-price {
  font-family: 'Playfair Display', serif;
  font-size: 32px;
  font-weight: 400;
  color: #17201D;
  margin: 0;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 8px;
}

.form-row {
  display: flex;
  gap: 16px;
}

.form-group {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.form-group label {
  font-size: 11px;
  font-weight: 700;
  color: #17201D;
  margin-bottom: 8px;
}

.label-row label {
  margin-bottom: 0;
}

.char-count {
  font-size: 11px;
  color: #717D84;
}

.form-group input,
.form-group textarea {
  width: 100%;
  box-sizing: border-box;
  background-color: #FFFFFF;
  border: 1px solid #EAE5DD;
  border-radius: 12px;
  padding: 14px 16px;
  font-size: 13px;
  font-family: inherit;
  color: #17201D;
  outline: none;
  transition: border-color 0.2s;
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: #A0AAB0;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #D37435;
}

.form-group input.input-error,
.form-group textarea.input-error {
  border-color: #C0392B;
  background-color: #FFF8F7;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.error-text {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 500;
  color: #C0392B;
}

.server-error {
  padding: 12px 14px;
  border-radius: 10px;
  background-color: #FDEDEC;
  border: 1px solid #F5C6CB;
  color: #922B21;
  font-size: 12px;
  line-height: 1.4;
}

/* FOOTER */
.modal-footer {
  padding: 20px 30px 30px 30px;
}

.submit-btn {
  width: 100%;
  background-color: #E8AD5B;
  color: #17201D;
  border: none;
  border-radius: 999px;
  padding: 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background-color 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background-color: #D89A45;
}

.submit-btn:disabled {
  background-color: #EAE5DD;
  color: #A0AAB0;
  cursor: not-allowed;
}

.dot-separator {
  margin: 0 8px;
  font-size: 16px;
}

@media (max-width: 600px) {
  .form-row {
    flex-direction: column;
  }
  .modal-container {
    max-height: 90vh;
  }
}
</style>