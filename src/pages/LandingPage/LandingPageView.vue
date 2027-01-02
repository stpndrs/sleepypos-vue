<script setup>
import { ref, computed, onMounted, onUnmounted} from 'vue'
import heroImage from '@/assets/hero-chef.jpg'
import Button from '@/components/Button.vue'
import MenuCard from '@/components/MenuCard.vue'
import DetailPreorder from '@/components/DetailPreorder.vue'
import ChatBoox from '@/components/ChatBox.vue'
const menuItems = ref([
  {
    id: 1,
    category: 'CHEESECUIT',
    title: 'Classic Crunchy Cheesecuit',
    price: 'Rp 28.000',
    description: 'Layer biskuit renyah berpadu krim keju melimpah dan taburan keju parut gurih',
    image: ''
  },
  {
    id: 2,
    category: 'CHEESECUIT',
    title: 'Double Choco Cheesecuit',
    price: 'Rp 32.000',
    description: 'Perpaduan krim keju lembut dengan cokelat lumer premium',
    image: ''
  },
  {
    id: 3,
    category: 'COFFEE',
    title: 'Sleepy Ruben Milk Coffe',
    price: 'Rp 25.000',
    description: 'lorem ipsum dolor somting i forgot',
    image: ''
  },
  {
    id: 4,
    category: 'COFFEE',
    title: 'Caramel Machiato Chill',
    price: 'Rp 22.000',
    description: 'lorem ipsum dolor somting i forgot',
    image: ''
  },
  {
    id: 5,
    category: 'bundle',
    title: 'Combo Santai(Chesecuit + kopi)',
    price: 'Rp 45.000',
    description: 'lorem ipsum dolor somting i forgot',
    image: ''
  },
  {
    id: 6,
    category: 'bundle',
    title: 'Combo Sweet Tooth',
    price: 'Rp 52.000',
    description: 'lorem ipsum dolor somting i forgot',
    image: ''
  }
])

const handleExploreMenu = () => {
  console.log('Tombol explore ditekan!')
}

const categories = ['Semua', 'Cheesecuit', 'Coffee', 'Bundles']
const activeCategory = ref('Semua')
const showImage = ref(false)
const selectedImageUrl = ref('')
const showPreorderModal = ref(false)
const selectedPreorderData = ref(null)

const selectCategory = (category) => {
  activeCategory.value = category
}

const handleOrder = (orderData) => {
  selectedPreorderData.value = orderData
  showPreorderModal.value = true
}

const handleConfirmOrder = (finalData) => {
  console.log('Pesanan disubmit:', finalData)
  alert(`Pesanan ${finalData.title} (x${finalData.quantity}) atas nama ${finalData.customerInfo.name} telah diterima!`)
  
  showPreorderModal.value = false
}
const handleKeydown = (e) => {
  if (e.key === 'Escape' && showPreorderModal.value) {
    showPreorderModal.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
const categoryMap = {
  Cheesecuit: 'cheesecuit',
  Coffee: 'coffee',
  Bundles: 'bundle'
}

const filteredMenuItems = computed(() => {
  if (activeCategory.value === 'Semua') return menuItems.value
  const target = categoryMap[activeCategory.value] ?? activeCategory.value.toLowerCase()
  return menuItems.value.filter(
    (item) => item.category.toLowerCase() === target
  )
})
const phone = ref('')

const onlyNumber = (e) => {
  const cleaned = e.target.value.replace(/\D/g, '')
  phone.value = cleaned
  e.target.value = cleaned
}

const isMenuOpen = ref(false)

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const closeMenu = () => {
  isMenuOpen.value = false
}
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
            <button v-for="cat in categories" :key="cat" :class="['filter-btn', { active: activeCategory === cat }]"
              @click="selectCategory(cat)">
              {{ cat }}
            </button>
          </div>
        </div>

        <div class="body-menu">

        </div>
      </section>

      <div class="menu">
        

        <div class="body-menu" @click="handleImageClick">
          <MenuCard v-for="item in filteredMenuItems"
            :key="item.id"
            :id="item.id"
            :category="item.category"
            :title="item.title"
            :price="item.price"
            :description="item.description"
            :image="item.image"
            @order="handleOrder"
            @show-preview="openImage" />
        </div>
      </div>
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

          <div class="complain-form">
            <div class="form-row">
              <div class="form-group">
                <label>Nama Lengkap</label>
                <input type="text" placeholder="Jane Smith" />
              </div>

              <div class="form-group">
                <label>Nomor Telepon / WhatsApp</label>
                  <input
                    v-model="phone"
                    type="text"
                    inputmode="numeric"
                    placeholder="(503) 555-0123"
                    @input="onlyNumber"
                  />
              </div>
            </div>
            
            <div class="form-group">
              <label>Pesan Anda</label>
              <textarea placeholder="Tell us how we can help..."></textarea>
            </div>
            
            <button class="complain-btn">
              Send message <span>&rarr;</span>
            </button>
          </div>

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
            © 2025 Sleepy Ruben
          </div>
        </div>
      </div>
      
    </section>
<DetailPreorder 
      :show="showPreorderModal"
      :orderData="selectedPreorderData"
      @close="showPreorderModal = false"
      @confirm="handleConfirmOrder"
    />
    <ChatBoox />

  </div>
</template>

<style scoped>

.page-identity{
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
  background-color: #E8AD5B;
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
  color: #17201D;
}

.complain-subtitle {
  font-family: DM sans;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.complain-title {
  font-family: Newsreader;
  font-size: 56px;
  letter-spacing: -1px;

  line-height: 1.1;
  font-weight: 400;
  margin: 16px 0;

}

.complain-description {
  font-family: DM Sans;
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
  font-family: DM Sans;
  font-size: 13px;
  margin-bottom: 8px;
}

.detail-box p {
  font-family: DM Sans;
  font-size: 13px;
  color: rgba(23, 32, 29, 0.8);
  margin: 0;
  line-height: 15px;
}

.complain-form {
  flex: 1;
  background-color: #F8F6F3;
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
  color: #17201D;
}

.form-group input,
.form-group textarea {
  padding: 14px 16px;
  border: 1px solid #EBEBEB;
  border-radius: 8px;
  font-size: 13px;
  background-color: #FFFFFF;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #E8AD5B;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.complain-btn {
  background-color: #E8AD5B;
  color: #17201D;
  border: none;
  border-radius: 999px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.complain-btn:hover {
  background-color: #d8a353;
}

.company-tag {
  font-family: DM Sans;
  background-color: #17201D;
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
  color: #FFFFFF;
}

.tag-icon {
  background-color: #E8AD5B;
  color: #17201D;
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
  color: #717D84;
}
.body-menu {
  
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-top: 32px;
  width: 100%;
}

.page-container{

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
  margin: 0 auto ;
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
  font-family: DM-sans;
  font-size: 30px;
  color: #1a1a1a;
  font-weight: 700;
  margin: 0;
}

.nav-links {
  font-family: Poppins;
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
.nav-item::after {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 4px;
  height: 2px;
  background-color: #d8a353;
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.25s ease;
}

.nav-item:hover,
.nav-item.active {
  color: #d8a353;
}
.nav-item:hover::after,
.nav-item.active::after {
  transform: scaleX(1);
}

.page-body {
  font-family: Newsreader;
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
  font-family: Newsreader;
  font-size: 52px;
  line-height: 50px;
  font-weight: 50px;
  margin: 20px 0;
}

.italic-text {
  font-style: italic;
  color: #d8a353;
}

.hero-description {
  font-family: Newsreader;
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
  font-family: Newsreader;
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
  font-family: DM Sans;
  background-color: #ffffff;
  color: #374151;
   font-size: 10px;
  font-weight: 500;
  border: 1px solid #e5e7eb;
  padding: 10px 24px;
  border-radius: 999px;
 
}

.filter-btn:hover {
  border-color: #17201d;
}

.filter-btn.active {
  
  background-color: #17201d;
  color: #ffffff;
  border-color: #17201d;  
}
@media screen and (max-width: 768px) {

  .menu-toggle {
    display: flex;
  }

  .nav-links {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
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
.nav-item::after {
    left: 8px;
    right: 8px;
    bottom: 2px;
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

  .nav-links {
    flex-wrap: nowrap;
    gap: 2px;
    padding: 0;
  }

  .nav-item {
    font-size: clamp(13px, 3.6vw, 16px);
    padding: 6px 8px;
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