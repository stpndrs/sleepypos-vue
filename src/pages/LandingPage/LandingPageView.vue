<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { useToast } from '@/composables/useToast.js';
import heroImage from '@/assets/hero-chef.jpg';
import Button from '@/components/Button.vue';
import MenuCard from '@/components/MenuCard.vue';
import DetailPreorder from '@/components/DetailPreorder.vue';
import ChatBoox from '@/components/ChatBox.vue';

const API_URL = import.meta.env.VITE_APP_API_URL;
const { addToast } = useToast();

// Menu & filter kategori
const menuItems = ref([]);
const isLoadingMenus = ref(false);
const categories = ['Semua', 'Cheesecuit', 'Coffee', 'Bundles'];
const activeCategory = ref('Semua');

const categoryQueryMap = {
  Cheesecuit: 'cheesecuit',
  Coffee: 'coffee',
  Bundles: 'bundles',
};

// Modal preview gambar & pre-order
const showImage = ref(false);
const selectedImageUrl = ref('');
const showPreorderModal = ref(false);
const selectedPreorderData = ref(null);
const isSubmittingPreorder = ref(false);
const preorderError = ref('');
const showPreorderSuccess = ref(false);
const preorderSuccessData = ref(null);

// Form kontak
const contactName = ref('');
const phone = ref('');
const contactMessage = ref('');
const isSubmittingContact = ref(false);

// Navbar mobile
const isMenuOpen = ref(false);

const extractMenus = (response) => {
  if (Array.isArray(response.data?.data)) return response.data.data;
  if (Array.isArray(response.data?.data?.items)) return response.data.data.items;
  if (Array.isArray(response.data?.data?.data)) return response.data.data.data;
  if (Array.isArray(response.data)) return response.data;
  return [];
};

const getErrorMessage = (error, fallback) => {
  const msg = error.response?.data?.message;
  return Array.isArray(msg) ? msg[0] : msg || fallback;
};

// 1. Ambil daftar menu dari backend
const fetchMenus = async (category = activeCategory.value) => {
  isLoadingMenus.value = true;
  try {
    const queryCategory = categoryQueryMap[category];
    const response = await axios.get(`${API_URL}/landingpage/menus`, {
      params: queryCategory ? { category: queryCategory } : undefined,
    });

    menuItems.value = extractMenus(response).map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      price: item.price,
      priceNumeric: item.priceNumeric,
      unit: item.unit,
      description: item.description ?? '',
      image: item.image ?? '',
    }));
  } catch (error) {
    addToast(getErrorMessage(error, 'Gagal memuat daftar menu'), 'danger');
    console.error('Gagal memuat daftar menu:', error);
    menuItems.value = [];
  } finally {
    isLoadingMenus.value = false;
  }
};

const selectCategory = (category) => {
  activeCategory.value = category;
  fetchMenus(category);
};

const handleExploreMenu = () => {
  document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
};

// Preview gambar menu
const openImage = (imageUrl) => {
  if (!imageUrl) return;
  selectedImageUrl.value = imageUrl;
  showImage.value = true;
};

const closeImage = () => {
  showImage.value = false;
  selectedImageUrl.value = '';
};

// 2. Modal & submit pre-order
const handleOrder = (orderData) => {
  preorderError.value = '';
  selectedPreorderData.value = orderData;
  showPreorderModal.value = true;
};

const closePreorderModal = () => {
  if (isSubmittingPreorder.value) return;
  showPreorderModal.value = false;
  preorderError.value = '';
};

const closePreorderSuccess = () => {
  showPreorderSuccess.value = false;
  preorderSuccessData.value = null;
};

const handleConfirmOrder = async (finalData) => {
  if (isSubmittingPreorder.value) return;

  preorderError.value = '';

  const rawId = finalData?.productId ?? finalData?.id;
  const productId = String(rawId ?? '').trim();
  const quantity = Number(finalData?.quantity);
  const name = String(finalData?.customerInfo?.name ?? '').trim();
  const phoneNumber = String(finalData?.customerInfo?.phone ?? '').trim();
  const notes = String(finalData?.customerInfo?.notes ?? '').trim();

  if (!productId) {
    preorderError.value = 'Produk wajib dipilih';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    preorderError.value = 'Quantity harus berupa angka bulat minimal 1';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (!name || !phoneNumber) {
    preorderError.value = 'Mohon isi ini terlebih dahulu';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (name.length > 100) {
    preorderError.value = 'Nama maksimal 100 karakter';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (!/^\d+$/.test(phoneNumber)) {
    preorderError.value = 'Harus kirim angka';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (phoneNumber.length > 20) {
    preorderError.value = 'Nomor telepon maksimal 20 digit';
    addToast(preorderError.value, 'danger');
    return;
  }

  if (notes.length > 500) {
    preorderError.value = 'Catatan maksimal 500 karakter';
    addToast(preorderError.value, 'danger');
    return;
  }

  isSubmittingPreorder.value = true;
  try {
    const payload = {
      productId,
      quantity,
      customerInfo: {
        name,
        phone: phoneNumber,
        ...(notes ? { notes } : {}),
      },
    };

    const response = await axios.post(`${API_URL}/landingpage/preorders`, payload);
    const createdSale = response.data?.data ?? {};
    const successMsg =
      response.data?.message ||
      `Pesanan ${finalData?.title || 'menu'} (x${quantity}) berhasil disimpan!`;

    preorderSuccessData.value = {
      message: successMsg,
      code: createdSale.code || '-',
      title: finalData?.title || 'Menu pilihan',
      quantity,
      customerName: createdSale.customerName || name,
      customerPhone: createdSale.customerPhone || phoneNumber,
      notes: createdSale.notes || notes || '',
      totalPriceFormatted:
        createdSale.totalPriceFormatted ||
        `Rp ${(Number(finalData?.totalPrice) || 0).toLocaleString('id-ID')}`,
    };

    showPreorderModal.value = false;
    showPreorderSuccess.value = true;
    addToast(successMsg, 'success');
  } catch (error) {
    const msg = getErrorMessage(error, 'Gagal mengirim pesanan pre-order');
    preorderError.value = msg;
    addToast(msg, 'danger');
    console.error('Gagal mengirim preorder:', error);
  } finally {
    isSubmittingPreorder.value = false;
  }
};

// 3. Validasi angka & submit form kontak
const onlyNumber = (e) => {
  const cleaned = e.target.value.replace(/\D/g, '').slice(0, 20);
  phone.value = cleaned;
  e.target.value = cleaned;
};

const handleSubmitContact = async () => {
  if (isSubmittingContact.value) return;

  const name = contactName.value.trim();
  const phoneNumber = phone.value.trim();
  const message = contactMessage.value.trim();

  if (!name || !phoneNumber || !message) {
    addToast('Mohon isi ini terlebih dahulu', 'danger');
    return;
  }

  if (name.length > 100) {
    addToast('Nama maksimal 100 karakter', 'danger');
    return;
  }

  if (!/^\d+$/.test(phoneNumber)) {
    addToast('Harus kirim angka', 'danger');
    return;
  }

  if (phoneNumber.length > 20) {
    addToast('Nomor telepon maksimal 20 digit', 'danger');
    return;
  }

  if (message.length > 1000) {
    addToast('Pesan maksimal 1000 karakter', 'danger');
    return;
  }

  isSubmittingContact.value = true;
  try {
    const response = await axios.post(`${API_URL}/landingpage/contacts`, {
      name,
      phone: phoneNumber,
      message,
    });

    addToast(response.data?.message || 'Pesan berhasil dikirim', 'success');
    contactName.value = '';
    phone.value = '';
    contactMessage.value = '';
  } catch (error) {
    addToast(getErrorMessage(error, 'Gagal mengirim pesan'), 'danger');
    console.error('Gagal mengirim pesan:', error);
  } finally {
    isSubmittingContact.value = false;
  }
};

// Keyboard & navbar mobile
const handleKeydown = (e) => {
  if (e.key === 'Escape') {
    if (showPreorderSuccess.value) {
      closePreorderSuccess();
      return;
    }
    if (showPreorderModal.value && !isSubmittingPreorder.value) {
      closePreorderModal();
      return;
    }
    if (showImage.value) {
      closeImage();
    }
  }
};

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value;
};

const closeMenu = () => {
  isMenuOpen.value = false;
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  fetchMenus();
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <div class="page-container">
    <header id="home" class="page-header">
      <div class="page-identity">
        <div class="logo">
          <h2>Sleepy Ruben</h2>
        </div>

        <button
          type="button"
          class="menu-toggle"
          :class="{ active: isMenuOpen }"
          aria-label="Toggle menu"
          @click="toggleMenu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav class="nav-links" :class="{ open: isMenuOpen }">
          <a href="#home" class="nav-item" @click="closeMenu">Home</a>
          <a href="#menu" class="nav-item" @click="closeMenu">Menus</a>
          <a href="#contact" class="nav-item" @click="closeMenu">Contact</a>
        </nav>
      </div>
    </header>

    <section class="page-body">
      <section class="hero-card">
        <div class="hero-content">
          <div class="main-text">
            <span class="hero-subtitle">CHEESECUIT · COFFEE</span>
            <h1 class="hero-title">
              A sweet break <br />
              <span class="italic-text">worth</span> slowing <br />
              down for.
            </h1>
            <p class="hero-description">
              Nikmati kelembutan krim keju berpadu renyahnya biskuit pilihan,
              disempurnakan dengan racikan kopi spesial dari Sleepy Ruben. Pas
              untuk menemani momen santai dan rehat sejenak dari kesibukanmu.
            </p>
            <Button variant="primary-solid" class="hero-btn" @click="handleExploreMenu">
              Explore the menu
              <span class="arrow">&rarr;</span>
            </Button>
          </div>

          <div class="hero-footer">
            <span>Buka Setiap Hari</span>
            <span class="dot">•</span>
            <span>08:00–22:00 WIB</span>
          </div>
        </div>

        <div class="hero-image-wrapper">
          <img :src="heroImage" alt="Chef" class="hero-image" />
          <div class="floating-badge">
            <span class="badge-tag">FROM THE FIELD</span>
            <p class="badge-title">To your table.</p>
          </div>
        </div>
      </section>

      <section id="menu" class="menu">
        <div class="header-menu">
          <div class="header-text">
            <span class="menu-subtitle">RASA PILIHAN</span>
            <h2 class="menu-title">
              Our Signature <span class="italic-title">Menus</span>
            </h2>
            <p class="menu-description">
              Kombinasi manis, gurih, dan segarnya sajian spesial<br />
              Cheesecuit serta Kopi racikan Sleepy Ruben.
            </p>
          </div>

          <div class="category-filters">
            <button
              v-for="cat in categories"
              :key="cat"
              type="button"
              :class="['filter-btn', { active: activeCategory === cat }]"
              @click="selectCategory(cat)"
            >
              {{ cat }}
            </button>
          </div>
        </div>

        <p v-if="isLoadingMenus" class="menu-empty">Memuat daftar menu...</p>
        <div v-else-if="menuItems.length > 0" class="body-menu">
          <MenuCard
            v-for="item in menuItems"
            :key="item.id"
            :id="item.id"
            :category="item.category"
            :title="item.title"
            :price="item.price"
            :description="item.description"
            :image="item.image"
            @order="handleOrder"
            @show-preview="openImage"
          />
        </div>
        <p v-else class="menu-empty">Belum ada menu tersedia.</p>
      </section>
    </section>

    <section id="contact" class="page-footer">
      <div class="complain">
        <div class="complain-wrapper">
          <div class="complain-info">
            <span class="complain-subtitle">HUBUNGI KAMI</span>
            <h1 class="complain-title">
              Your Sweet<br />
              Treat is<br />
              Waiting.
            </h1>
            <p class="complain-description">
              Punya pertanyaan seputar varian rasa, pesanan khusus acara, atau kerjasama? Kirimkan pesanmu di sini, kami siap membantu!
            </p>

            <hr class="complain-divider" />

            <div class="complain-details">
              <div class="detail-box">
                <strong>Visit</strong>
                <p>Jl. Utama No. 12, Surabaya, Jawa<br />Timur</p>
              </div>
              <div class="detail-box">
                <strong>Reach us</strong>
                <p>+62 812-3456-7890<br />hello@sleepyruben.com</p>
              </div>
            </div>
          </div>

          <form class="complain-form" @submit.prevent="handleSubmitContact">
            <div class="form-row">
              <div class="form-group">
                <label>Nama Lengkap</label>
                <input
                  v-model="contactName"
                  type="text"
                  maxlength="100"
                  placeholder="Jane Smith"
                  :disabled="isSubmittingContact"
                />
              </div>

              <div class="form-group">
                <label>Nomor Telepon / WhatsApp</label>
                <input
                  v-model="phone"
                  type="text"
                  inputmode="numeric"
                  maxlength="20"
                  placeholder="081234567890"
                  :disabled="isSubmittingContact"
                  @input="onlyNumber"
                />
              </div>
            </div>

            <div class="form-group">
              <label>Pesan Anda</label>
              <textarea
                v-model="contactMessage"
                maxlength="1000"
                placeholder="Tell us how we can help..."
                :disabled="isSubmittingContact"
              ></textarea>
            </div>

            <button
              type="submit"
              class="complain-btn"
              :disabled="isSubmittingContact"
            >
              <template v-if="isSubmittingContact">Mengirim...</template>
              <template v-else>Send message <span>&rarr;</span></template>
            </button>
          </form>
        </div>
      </div>

      <div class="company-tag">
        <div class="company-tag-wrapper">
          <div class="tag-logo">
            <span class="tag-icon">M</span>
            Sleepy Ruben
          </div>
          <div class="tag-text">
            Seasonal food. Thoughtful people. Good evenings.
          </div>
          <div class="tag-copyright">
            © 2027 Sleepy Ruben
          </div>
        </div>
      </div>
    </section>

    <DetailPreorder
      :show="showPreorderModal"
      :orderData="selectedPreorderData"
      :submitting="isSubmittingPreorder"
      :server-error="preorderError"
      @close="closePreorderModal"
      @confirm="handleConfirmOrder"
    />

    <div
      v-if="showPreorderSuccess && preorderSuccessData"
      class="success-overlay"
      @click.self="closePreorderSuccess"
    >
      <div
        class="success-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preorder-success-title"
      >
        <div class="success-icon" aria-hidden="true">&#10003;</div>
        <span class="success-subtitle">PRE-ORDER DITERIMA</span>
        <h2 id="preorder-success-title" class="success-title">Pesanan Berhasil!</h2>
        <p class="success-desc">
          {{ preorderSuccessData.message }}. Tim Sleepy Ruben akan segera menghubungi kamu lewat WhatsApp untuk konfirmasi.
        </p>

        <div class="success-card">
          <div class="success-row">
            <span>Kode Pesanan</span>
            <strong class="success-code">{{ preorderSuccessData.code }}</strong>
          </div>
          <div class="success-row">
            <span>Menu</span>
            <strong class="success-value">
              {{ preorderSuccessData.title }} (x{{ preorderSuccessData.quantity }})
            </strong>
          </div>
          <div class="success-row">
            <span>Atas Nama</span>
            <strong class="success-value">{{ preorderSuccessData.customerName }}</strong>
          </div>
          <div class="success-row">
            <span>WhatsApp</span>
            <strong class="success-value">{{ preorderSuccessData.customerPhone }}</strong>
          </div>
          <div v-if="preorderSuccessData.notes" class="success-row">
            <span>Catatan</span>
            <strong class="success-value">{{ preorderSuccessData.notes }}</strong>
          </div>
          <hr class="success-divider" />
          <div class="success-row success-total">
            <span>Total Estimasi</span>
            <strong>{{ preorderSuccessData.totalPriceFormatted }}</strong>
          </div>
        </div>

        <button type="button" class="success-btn" @click="closePreorderSuccess">
          Selesai
        </button>
      </div>
    </div>

    <div v-if="showImage" class="image-overlay" @click.self="closeImage">
      <div class="image-modal">
        <button
          type="button"
          class="image-close"
          aria-label="Tutup gambar"
          @click="closeImage"
        >
          &times;
        </button>
        <img :src="selectedImageUrl" alt="Preview menu" />
      </div>
    </div>

    <ChatBoox />
  </div>
</template>

<style scoped>
.page-identity {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.page-footer {
  display: flex;
  margin-bottom: -80px;
  margin-top: 60px;
  flex-direction: column;
}

.complain {
  background-color: #e8ad5b;
  display: flex;
  justify-content: center;
  padding: 80px 40px;
}

.complain-wrapper {
  display: flex;
  justify-content: space-between;
  gap: 40px;
  width: 100%;
  max-width: 1000px;
}

.complain-info {
  max-width: 450px;
  color: #17201d;
}

.complain-subtitle {
  font-family: 'DM Sans', sans-serif;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.complain-title {
  font-family: 'Newsreader', serif;
  font-size: 56px;
  letter-spacing: -1px;
  line-height: 1.1;
  font-weight: 400;
  margin: 16px 0;
}

.complain-description {
  font-family: 'DM Sans', sans-serif;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 40px;
  color: rgba(23, 32, 29, 0.8);
}

.complain-divider {
  border: none;
  border-top: 1px solid rgba(23, 32, 29, 0.15);
  margin-bottom: 30px;
}

.complain-details {
  display: flex;
  gap: 50px;
}

.detail-box strong {
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  margin-bottom: 8px;
}

.detail-box p {
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  color: rgba(23, 32, 29, 0.8);
  margin: 0;
  line-height: 15px;
}

.complain-form {
  flex: 1;
  background-color: #f8f6f3;
  padding: 40px;
  border-radius: 24px;
  max-width: 500px;
}

.form-row {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.form-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
}

.form-group label {
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 8px;
  color: #17201d;
}

.form-group input,
.form-group textarea {
  padding: 14px 16px;
  border: 1px solid #ebebeb;
  border-radius: 8px;
  font-size: 13px;
  background-color: #ffffff;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #e8ad5b;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.complain-btn {
  background-color: #e8ad5b;
  color: #17201d;
  border: none;
  border-radius: 999px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.complain-btn:hover:not(:disabled) {
  background-color: #d8a353;
}

.complain-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.company-tag {
  font-family: 'DM Sans', sans-serif;
  background-color: #17201d;
  display: flex;
  justify-content: center;
  padding: 24px 40px;
}

.company-tag-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  max-width: 1000px;
}

.tag-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
  font-size: 14px;
  color: #ffffff;
}

.tag-icon {
  background-color: #e8ad5b;
  color: #17201d;
  width: 24px;
  height: 24px;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.tag-text,
.tag-copyright {
  font-size: 11px;
  color: #717d84;
}

.body-menu {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-top: 32px;
  width: 100%;
}

.menu-empty {
  margin-top: 32px;
  padding: 32px;
  text-align: center;
  border: 1px dashed #e5e7eb;
  border-radius: 16px;
  color: #6b7280;
  font-family: 'DM Sans', sans-serif;
}

.page-container {
  background-color: #ffffff;
  min-height: 100px;
  box-sizing: border-box;
}

.page-header {
  position: relative;
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px 0;
}

.menu-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 36px;
  height: 36px;
  padding: 6px;
  background: transparent;
  border: none;
  cursor: pointer;
}

.menu-toggle span {
  display: block;
  width: 100%;
  height: 2.5px;
  background-color: #17201d;
  border-radius: 2px;
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.menu-toggle.active span:nth-child(1) {
  transform: translateY(7.5px) rotate(45deg);
}

.menu-toggle.active span:nth-child(2) {
  opacity: 0;
}

.menu-toggle.active span:nth-child(3) {
  transform: translateY(-7.5px) rotate(-45deg);
}

.logo h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 30px;
  color: #1a1a1a;
  font-weight: 700;
  margin: 0;
}

.nav-links {
  font-family: 'Poppins', sans-serif;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px;
  flex-wrap: nowrap;
}

.nav-item {
  position: relative;
  text-decoration: none;
  color: #333333;
  padding: 8px 20px;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.25s ease;
}

.nav-item:hover,
.nav-item.active {
  color: #d8a353;
}

.page-body {
  font-family: 'Newsreader', serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 60px;
}

.hero-card {
  display: flex;
  width: 100%;
  max-width: 1000px;
  background-color: #17201d;
  border-radius: 32px;
  overflow: hidden;
  color: #ffffff;
}

.hero-content {
  flex: 1;
  width: 50%;
  padding: 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}

.hero-subtitle {
  color: #d8a353;
  font-weight: 600;
  font-size: 10px;
  letter-spacing: 2px;
  text-transform: uppercase;
  display: block;
}

.hero-title {
  font-family: 'Newsreader', serif;
  font-size: 52px;
  line-height: 50px;
  font-weight: 400;
  margin: 20px 0;
}

.italic-text {
  font-style: italic;
  color: #d8a353;
}

.hero-description {
  font-family: 'Newsreader', serif;
  color: #a0aab0;
  font-size: 15px;
  margin: 0 0 30px 0;
  max-width: 380px;
}

.hero-btn {
  background-color: #d8a353;
  color: #17201d;
  border-radius: 999px;
  border-color: #d8a353;
  padding: 12px 24px;
  font-size: 15px;
  width: fit-content;
}

.hero-btn:hover {
  background-color: #c29045;
  border-color: #c29045;
}

.hero-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.141);
  padding-top: 24px;
  font-size: 10px;
  color: #717d84;
}

.hero-image-wrapper {
  flex: 1;
  width: 50%;
  position: relative;
  min-height: 450px;
}

.hero-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

.floating-badge {
  position: absolute;
  bottom: 24px;
  right: 24px;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 12px 20px;
  border-radius: 12px;
  text-align: right;
}

.badge-tag {
  font-size: 10px;
  letter-spacing: 1px;
  color: #d0d0d0;
  display: block;
}

.badge-title {
  font-style: italic;
  font-size: 15px;
  margin: 4px 0 0 0;
}

.menu {
  width: 100%;
  max-width: 1000px;
}

.header-menu {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
}

.menu-subtitle {
  color: #d8a353;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 2px;
  text-transform: uppercase;
  display: block;
  margin-bottom: 8px;
}

.menu-title {
  font-size: 50px;
  font-weight: 500;
  color: #17201d;
  margin: 0 0 16px 0;
  line-height: 1.1;
}

.italic-title {
  font-style: italic;
  font-weight: 400;
}

.menu-description {
  font-family: 'Newsreader', serif;
  color: #6b7280;
  font-size: 0.95rem;
  line-height: 1.5;
  margin: 0;
}

.category-filters {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
}

.filter-btn {
  font-family: 'DM Sans', sans-serif;
  background-color: #ffffff;
  color: #374151;
  font-size: 10px;
  font-weight: 500;
  border: 1px solid #e5e7eb;
  padding: 10px 24px;
  border-radius: 999px;
  cursor: pointer;
}

.filter-btn:hover {
  border-color: #17201d;
}

.filter-btn.active {
  background-color: #17201d;
  color: #ffffff;
  border-color: #17201d;
}

.image-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.65);
}

.image-modal {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  padding: 12px;
  border-radius: 16px;
  background-color: #ffffff;
  box-sizing: border-box;
}

.image-modal img {
  display: block;
  max-width: calc(90vw - 24px);
  max-height: calc(90vh - 24px);
  object-fit: contain;
  border-radius: 10px;
}

.image-close {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background-color: #17201d;
  color: #ffffff;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.success-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background-color: rgba(23, 32, 29, 0.72);
  box-sizing: border-box;
}

.success-modal {
  width: 100%;
  max-width: 440px;
  padding: 32px 28px;
  border-radius: 24px;
  background-color: #f9f6f0;
  text-align: center;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22);
  box-sizing: border-box;
}

.success-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 50%;
  background-color: #e8ad5b;
  color: #17201d;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 700;
}

.success-subtitle {
  display: block;
  font-family: 'DM Sans', sans-serif;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  color: #d37435;
  text-transform: uppercase;
  margin-bottom: 6px;
}

.success-title {
  margin: 0 0 10px;
  font-family: 'Newsreader', serif;
  font-size: 30px;
  font-weight: 500;
  color: #17201d;
  line-height: 1.15;
}

.success-desc {
  margin: 0 0 20px;
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  line-height: 1.55;
  color: #6b7280;
}

.success-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px;
  margin-bottom: 22px;
  border-radius: 16px;
  background-color: #efe9de;
  font-family: 'DM Sans', sans-serif;
  text-align: left;
}

.success-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  font-size: 13px;
  color: #6b7280;
}

.success-value {
  color: #17201d;
  text-align: right;
  max-width: 62%;
  word-break: break-word;
}

.success-code {
  color: #d37435;
  font-family: monospace;
  font-size: 13px;
  letter-spacing: 0.4px;
}

.success-divider {
  border: none;
  border-top: 1px solid #dfd8cc;
  margin: 4px 0;
}

.success-total {
  color: #17201d;
  font-size: 14px;
}

.success-total strong {
  font-family: 'Newsreader', serif;
  font-size: 22px;
  font-weight: 500;
}

.success-btn {
  width: 100%;
  padding: 14px 20px;
  border: none;
  border-radius: 999px;
  background-color: #e8ad5b;
  color: #17201d;
  font-family: 'DM Sans', sans-serif;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.success-btn:hover {
  background-color: #d89a45;
}

@media screen and (max-width: 768px) {
  .menu-toggle {
    display: flex;
    position: relative;
    z-index: 60;
  }

  .nav-links {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 55;
    flex-direction: column;
    align-items: flex-start;
    background-color: #ffffff;
    padding: 12px 16px 16px;
    gap: 4px;
    border-bottom: 1px solid #e5e7eb;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  }

  .nav-links.open {
    display: flex;
  }

  .nav-item {
    width: 100%;
    font-size: 16px;
    padding: 10px 8px;
    box-sizing: border-box;
  }

  .page-header {
    padding: 16px 0;
  }

  .page-identity {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 0 16px;
  }

  .logo h2 {
    font-size: clamp(16px, 4.5vw, 20px);
    white-space: nowrap;
  }

  .page-body {
    padding: 12px 16px 24px;
    gap: 40px;
  }

  .hero-card {
    padding: 0;
    position: relative;
    min-height: 540px;
    border-radius: 24px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    overflow: hidden;
  }

  .hero-image-wrapper {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    min-height: 0;
    z-index: 1;
  }

  .hero-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .hero-image-wrapper::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      rgba(23, 32, 29, 0.25) 0%,
      rgba(23, 32, 29, 0.92) 75%
    );
  }

  .floating-badge {
    top: 16px;
    right: 16px;
    bottom: auto;
    z-index: 3;
    padding: 8px 12px;
  }

  .badge-tag {
    font-size: 8px;
  }

  .badge-title {
    font-size: 12px;
  }

  .hero-content {
    position: relative;
    z-index: 2;
    width: 100%;
    padding: 88px 20px 28px;
    background: transparent;
    box-sizing: border-box;
  }

  .hero-title {
    font-size: 34px;
    line-height: 1.15;
    margin: 10px 0 16px;
  }

  .hero-description {
    font-size: 14px;
    line-height: 1.5;
    margin-bottom: 24px;
    color: #e5e7eb;
    max-width: 100%;
  }

  .hero-btn {
    width: 100%;
    justify-content: center;
    padding: 12px 20px;
    font-size: 14px;
  }

  .hero-footer {
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    padding-top: 16px;
    margin-top: 24px;
    width: 100%;
    justify-content: center;
  }

  .header-menu {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .menu-title {
    font-size: 34px;
  }

  .menu-description br {
    display: none;
  }

  .category-filters {
    flex-wrap: wrap;
    gap: 8px;
    padding-bottom: 0;
  }

  .filter-btn {
    padding: 8px 16px;
    font-size: 12px;
  }

  .body-menu {
    grid-template-columns: 1fr;
  }

  .page-footer {
    margin: 40px 0 0;
  }

  .complain {
    padding: 40px 20px;
    width: 100%;
    box-sizing: border-box;
  }

  .complain-wrapper {
    flex-direction: column;
    gap: 32px;
    width: 100%;
    box-sizing: border-box;
  }

  .complain-info {
    max-width: 100%;
    width: 100%;
    box-sizing: border-box;
  }

  .complain-title {
    font-size: 32px;
    margin: 12px 0;
  }

  .complain-description {
    font-size: 14px;
    margin-bottom: 24px;
    line-height: 1.6;
  }

  .complain-divider {
    margin-bottom: 20px;
  }

  .complain-details {
    flex-direction: column;
    gap: 16px;
  }

  .detail-box strong {
    font-size: 13px;
    display: block;
  }

  .detail-box p {
    font-size: 13px;
    line-height: 1.5;
  }

  .complain-form {
    flex: none;
    max-width: 100%;
    width: 100%;
    padding: 24px 20px;
    border-radius: 16px;
    box-sizing: border-box;
  }

  .form-row {
    flex-direction: column;
    gap: 0;
    margin-bottom: 0;
  }

  .form-group {
    margin-bottom: 16px;
  }

  .form-group label {
    font-size: 12px;
  }

  .form-group input,
  .form-group textarea {
    padding: 12px 14px;
    font-size: 14px;
    width: 100%;
    box-sizing: border-box;
  }

  .complain-btn {
    padding: 12px 20px;
    font-size: 14px;
    width: 100%;
    justify-content: center;
    box-sizing: border-box;
  }

  .company-tag {
    padding: 24px 20px;
  }

  .company-tag-wrapper {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
}
</style>