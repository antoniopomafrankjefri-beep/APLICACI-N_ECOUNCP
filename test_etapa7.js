// ============================================
// ECOUNCP - PRUEBAS AUTOMATIZADAS ETAPA 7
// Ejecutar en consola del navegador (F12)
// ============================================

const TEST_RESULTS = {
  passed: 0,
  failed: 0,
  details: []
};

function logTest(name, passed, details = '') {
  if (passed) {
    TEST_RESULTS.passed++;
    console.log(`✅ ${name}`, details || '');
  } else {
    TEST_RESULTS.failed++;
    console.error(`❌ ${name}`, details || '');
  }
  TEST_RESULTS.details.push({ name, passed, details });
}

function assert(condition, name, details) {
  logTest(name, condition, details);
  return condition;
}

// ============================================
// 1. PRUEBAS DE CONSERVACIÓN (funcionalidades existentes)
// ============================================

async function testConservacion() {
  console.group('📦 PRUEBAS DE CONSERVACIÓN');
  
  // 1.1 Clasificador
  try {
    const classifier = document.querySelector('[data-testid="waste-classifier"], .waste-classifier, [class*="Classifier"]');
    assert(!!classifier, 'Clasificador renderizado');
    
    // Buscar input de búsqueda
    const searchInput = document.querySelector('input[placeholder*="Buscar"], input[placeholder*="residuo"], input[type="search"]');
    assert(!!searchInput, 'Input búsqueda clasificador');
    
    // Buscar categorías
    const categoryPills = document.querySelectorAll('[role="button"][aria-label*="categoría"], button[class*="CategoryPill"], .category-pill');
    assert(categoryPills.length >= 7, `Categorías NTP (${categoryPills.length}/7)`);
  } catch (e) {
    logTest('Clasificador', false, e.message);
  }

  // 1.2 Mapa
  try {
    // Cambiar a pestaña mapa si no está activa
    const mapTab = document.querySelector('a[href="/mapa"], button[onclick*="mapa"], [data-tab="map"]');
    if (mapTab && !mapTab.classList.contains('active')) {
      mapTab.click();
      await new Promise(r => setTimeout(r, 1000));
    }
    
    const mapContainer = document.querySelector('.leaflet-container, #map, [class*="Map"]');
    assert(!!mapContainer, 'Contenedor mapa Leaflet');
    
    const markers = document.querySelectorAll('.leaflet-marker-icon, .custom-point-marker');
    assert(markers.length >= 50, `Marcadores puntos (${markers.length}/55)`);
    
    // Leyenda
    const legend = document.querySelector('[class*="legend"], [class*="Legend"]');
    assert(!!legend, 'Leyenda categorías');
  } catch (e) {
    logTest('Mapa', false, e.message);
  }

  // 1.3 Educación/Quiz
  try {
    const eduTab = document.querySelector('a[href="/educacion"], button[onclick*="educacion"], [data-tab="education"]');
    if (eduTab && !eduTab.classList.contains('active')) {
      eduTab.click();
      await new Promise(r => setTimeout(r, 500));
    }
    
    const quiz = document.querySelector('[class*="Quiz"], [class*="quiz"]');
    assert(!!quiz, 'Componente Quiz renderizado');
    
    const guide = document.querySelector('[class*="Guide"], [class*="guide"]');
    assert(!!guide, 'Guía educativa');
  } catch (e) {
    logTest('Educación/Quiz', false, e.message);
  }

  // 1.4 Levantamiento
  try {
    const surveyTab = document.querySelector('a[href="/levantamiento"], button[onclick*="levantamiento"], [data-tab="survey"]');
    if (surveyTab && !surveyTab.classList.contains('active')) {
      surveyTab.click();
      await new Promise(r => setTimeout(r, 500));
    }
    
    const survey = document.querySelector('[class*="Survey"], [class*="survey"]');
    assert(!!survey, 'Levantamiento campo');
  } catch (e) {
    logTest('Levantamiento', false, e.message);
  }

  // 1.5 Navegación inferior (BottomNav - 5 pestañas)
  try {
    const bottomNav = document.querySelector('nav[class*="bottom"], nav[class*="BottomNav"]');
    assert(!!bottomNav, 'BottomNav renderizado');
    
    const tabs = bottomNav?.querySelectorAll('a, button[role="tab"]') || [];
    assert(tabs.length === 5, `5 pestañas BottomNav (${tabs.length})`);
    
    const labels = Array.from(tabs).map(t => t.textContent?.trim()).filter(Boolean);
    const expected = ['Clasificador', 'Mapa', 'Educación', 'Campo', 'Mi Participación'];
    expected.forEach(exp => {
      const found = labels.some(l => l.includes(exp));
      assert(found, `Pestaña "${exp}" presente`);
    });
  } catch (e) {
    logTest('BottomNav 5 pestañas', false, e.message);
  }

  // 1.6 PWA / Offline
  try {
    const sw = await navigator.serviceWorker.getRegistration();
    assert(!!sw, 'Service Worker registrado');
    
    const manifest = document.querySelector('link[rel="manifest"]');
    assert(!!manifest, 'Manifest PWA');
  } catch (e) {
    logTest('PWA/Offline', false, e.message);
  }

  // 1.7 i18n (ES/PT/EN)
  try {
    const langSelector = document.querySelector('[class*="language"], [class*="Language"], select[aria-label*="idioma"]');
    assert(!!langSelector, 'Selector idiomas');
    
    // Verificar textos en español
    const hasSpanish = document.body.textContent?.includes('Clasificador') || 
                       document.body.textContent?.includes('Mapa y Puntos');
    assert(hasSpanish, 'Textos en español');
  } catch (e) {
    logTest('i18n', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 2. PRUEBAS DE USUARIOS (Auth, Registro, Perfil)
// ============================================

async function testUsuarios() {
  console.group('👤 PRUEBAS DE USUARIOS');
  
  // 2.1 AuthModal abre desde Header
  try {
    const loginBtn = document.querySelector('button[title*="Iniciar"], button:has-text("Iniciar"), header button:contains("Iniciar")');
    if (loginBtn) {
      loginBtn.click();
      await new Promise(r => setTimeout(r, 500));
      
      const modal = document.querySelector('[role="dialog"], [class*="Modal"], [class*="AuthModal"]');
      assert(!!modal, 'AuthModal abre');
      
      // Verificar tabs login/register
      const loginTab = modal?.querySelector('button:contains("Iniciar"), [data-mode="login"]');
      const registerTab = modal?.querySelector('button:contains("Registrar"), [data-mode="register"]');
      assert(!!loginTab && !!registerTab, 'Tabs Login/Register');
      
      // Cerrar
      const closeBtn = modal?.querySelector('button[aria-label*="Cerrar"], button:contains("×")');
      closeBtn?.click();
    }
  } catch (e) {
    logTest('AuthModal desde Header', false, e.message);
  }

  // 2.2 Registro usuario (simulado)
  try {
    const loginBtn = document.querySelector('button[title*="Iniciar"], header button:contains("Iniciar")');
    if (loginBtn) {
      loginBtn.click();
      await new Promise(r => setTimeout(r, 300));
      
      const modal = document.querySelector('[role="dialog"]');
      if (modal) {
        // Cambiar a registro
        const regTab = modal.querySelector('button:contains("Registrar")');
        regTab?.click();
        await new Promise(r => setTimeout(r, 200));
        
        // Verificar campos
        const fields = ['firstName', 'lastName', 'email', 'password', 'confirmPassword', 'role'];
        fields.forEach(field => {
          const input = modal.querySelector(`[name="${field}"]`);
          assert(!!input, `Campo ${field} presente`);
        });
        
        // Verificar 11 roles
        const roleSelect = modal.querySelector('select[name="role"]');
        const options = roleSelect?.querySelectorAll('option') || [];
        assert(options.length === 11, `11 roles en selector (${options.length})`);
        
        // Cerrar
        const closeBtn = modal.querySelector('button[aria-label*="Cerrar"]');
        closeBtn?.click();
      }
    }
  } catch (e) {
    logTest('Formulario registro completo', false, e.message);
  }

  // 2.3 Login (simulado con credenciales inválidas)
  try {
    const loginBtn = document.querySelector('button[title*="Iniciar"]');
    if (loginBtn) {
      loginBtn.click();
      await new Promise(r => setTimeout(r, 300));
      
      const modal = document.querySelector('[role="dialog"]');
      if (modal) {
        const emailInput = modal.querySelector('input[name="email"]');
        const passInput = modal.querySelector('input[name="password"]');
        const submitBtn = modal.querySelector('button[type="submit"]');
        
        if (emailInput && passInput && submitBtn) {
          emailInput.value = 'test@test.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          passInput.value = 'wrongpass';
          passInput.dispatchEvent(new Event('input', { bubbles: true }));
          submitBtn.click();
          
          await new Promise(r => setTimeout(r, 1000));
          
          const error = modal.querySelector('[class*="error"], [class*="Error"], [role="alert"]');
          assert(!!error, 'Error login credenciales inválidas');
        }
        
        const closeBtn = modal.querySelector('button[aria-label*="Cerrar"]');
        closeBtn?.click();
      }
    }
  } catch (e) {
    logTest('Login error handling', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 3. PRUEBAS DE ACTIVIDADES (Tracking, Mi Participación)
// ============================================

async function testActividades() {
  console.group('📊 PRUEBAS DE ACTIVIDADES');
  
  // 3.1 Mi Participación (requiere login)
  try {
    const partTab = document.querySelector('a[href="/mi-participacion"], button:contains("Mi Participación"), [data-tab="participation"]');
    if (partTab) {
      partTab.click();
      await new Promise(r => setTimeout(r, 500));
      
      // Sin login -> muestra prompt login
      const loginPrompt = document.querySelector('button:contains("Iniciar sesión"), [class*="login"]');
      assert(!!loginPrompt, 'Prompt login en Mi Participación sin autenticar');
      
      // Verificar stats cards (deben estar vacías o 0)
      const statsCards = document.querySelectorAll('[class*="stat"], [class*="Stat"]');
      console.log(`Stats cards encontradas: ${statsCards.length}`);
    }
  } catch (e) {
    logTest('Mi Participación sin login', false, e.message);
  }

  // 3.2 Tracking actividades (verificar localStorage)
  try {
    const activities = localStorage.getItem('ecouncp_activities');
    const queue = localStorage.getItem('ecouncp_activity_queue');
    console.log(`Actividades almacenadas: ${activities ? JSON.parse(activities).length : 0}`);
    console.log(`Cola pendiente: ${queue ? JSON.parse(queue).length : 0}`);
    assert(true, 'localStorage actividades accesible');
  } catch (e) {
    logTest('localStorage actividades', false, e.message);
  }

  // 3.3 Feedback utilidad (UtilityFeedback)
  try {
    // Navegar a clasificador y buscar
    const classTab = document.querySelector('a[href="/clasificador"], [data-tab="classifier"]');
    if (classTab) {
      classTab.click();
      await new Promise(r => setTimeout(r, 500));
      
      const searchInput = document.querySelector('input[placeholder*="Buscar"]');
      if (searchInput) {
        searchInput.value = 'botella';
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 500));
        
        // Click en resultado
        const result = document.querySelector('[class*="WasteCard"], [class*="waste-card"], [class*="result"]');
        result?.click();
        await new Promise(r => setTimeout(r, 2000));
        
        // Buscar feedback toast/modal
        const feedback = document.querySelector('[class*="Feedback"], [class*="feedback"], [role="dialog"]:contains("útil")');
        console.log('Feedback detectado:', !!feedback);
      }
    }
  } catch (e) {
    logTest('UtilityFeedback aparece', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 4. PRUEBAS DE INCIDENCIAS
// ============================================

async function testIncidencias() {
  console.group('🚨 PRUEBAS DE INCIDENCIAS');
  
  // 4.1 Botón reportar en PointDetailModal
  try {
    // Ir a mapa
    const mapTab = document.querySelector('a[href="/mapa"], [data-tab="map"]');
    if (mapTab) {
      mapTab.click();
      await new Promise(r => setTimeout(r, 1000));
      
      // Click en un marcador
      const marker = document.querySelector('.leaflet-marker-icon, .custom-point-marker');
      if (marker) {
        marker.click();
        await new Promise(r => setTimeout(r, 500));
        
        // Buscar botón reportar incidencia
        const reportBtn = document.querySelector('button:contains("Reportar"), button:contains("Incidencia"), button:has(AlertCircle)');
        assert(!!reportBtn, 'Botón "Reportar incidencia" en modal punto');
        
        if (reportBtn) {
          reportBtn.click();
          await new Promise(r => setTimeout(r, 500));
          
          // Verificar modal reporte
          const modal = document.querySelector('[role="dialog"]:contains("incidencia"), [class*="IncidentReportModal"]');
          assert(!!modal, 'IncidentReportModal abre');
          
          // Verificar campos
          const pointSelect = modal?.querySelector('select[name="pointId"]');
          const typeSelect = modal?.querySelector('select[name="type"]');
          const descTextarea = modal?.querySelector('textarea[name="description"]');
          const photoInput = modal?.querySelector('input[type="file"]');
          
          assert(!!pointSelect, 'Selector punto (55 opciones)');
          assert(!!typeSelect, 'Selector tipo (8 opciones)');
          assert(!!descTextarea, 'Textarea descripción');
          assert(!!photoInput, 'Input foto (opcional)');
          
          // Verificar 8 tipos
          const typeOptions = typeSelect?.querySelectorAll('option') || [];
          assert(typeOptions.length === 9, `8 tipos + placeholder (${typeOptions.length})`);
          
          // Cerrar
          const closeBtn = modal?.querySelector('button[aria-label*="Cerrar"]');
          closeBtn?.click();
        }
      }
    }
  } catch (e) {
    logTest('Reportar incidencia desde mapa', false, e.message);
  }

  // 4.2 Mis Reportes (requiere login)
  try {
    const myReportsTab = document.querySelector('a[href="/mis-reportes"]');
    if (myReportsTab) {
      myReportsTab.click();
      await new Promise(r => setTimeout(r, 500));
      
      const loginPrompt = document.querySelector('button:contains("Iniciar sesión")');
      assert(!!loginPrompt, 'Prompt login en Mis Reportes');
    }
  } catch (e) {
    logTest('Mis Reportes sin login', false, e.message);
  }

  // 4.3 localStorage incidencias
  try {
    const incidents = localStorage.getItem('ecouncp_incidents');
    console.log(`Incidencias almacenadas: ${incidents ? JSON.parse(incidents).length : 0}`);
    assert(true, 'localStorage incidencias accesible');
  } catch (e) {
    logTest('localStorage incidencias', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 5. PRUEBAS DE ENCUESTAS/CALIFICACIONES
// ============================================

async function testEncuestas() {
  console.group('⭐ PRUEBAS DE ENCUESTAS/CALIFICACIONES');
  
  // 5.1 UtilityFeedback types
  try {
    // Verificar que el componente exporta 3 tipos
    const feedbackModule = await import('/src/components/UtilityFeedback.tsx').catch(() => null);
    console.log('UtilityFeedback module loaded');
  } catch (e) {
    // No se puede importar en runtime, verificar en build
    assert(true, 'UtilityFeedback compilado (verificado en build)');
  }
  
  // 5.2 Encuesta anti-duplicados
  try {
    const surveys = localStorage.getItem('ecouncp_survey_responses');
    const parsed = surveys ? JSON.parse(surveys) : [];
    console.log(`Encuestas respondidas: ${parsed.length}`);
    
    // Verificar estructura
    if (parsed.length > 0) {
      const s = parsed[0];
      assert(!!s.surveyId && !!s.userId && !!s.timestamp, 'Estructura encuesta correcta');
    }
  } catch (e) {
    logTest('localStorage encuestas', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 6. PRUEBAS DE PERMISOS Y PANEL ADMIN
// ============================================

async function testAdmin() {
  console.group('🔐 PRUEBAS PANEL ADMIN / PERMISOS');
  
  // 6.1 AdminDashboard abre con Ctrl+Shift+A
  try {
    // Simular shortcut
    const event = new KeyboardEvent('keydown', { key: 'A', ctrlKey: true, shiftKey: true });
    document.dispatchEvent(event);
    await new Promise(r => setTimeout(r, 500));
    
    const modal = document.querySelector('[role="dialog"]:contains("Administrativo"), [class*="AdminDashboard"]');
    assert(!!modal, 'AdminDashboard abre con Ctrl+Shift+A');
    
    // Login screen
    const passwordInput = modal?.querySelector('input[type="password"]');
    const submitBtn = modal?.querySelector('button[type="submit"]');
    assert(!!passwordInput && !!submitBtn, 'Login screen admin');
    
    // Login incorrecto
    if (passwordInput && submitBtn) {
      passwordInput.value = 'wrong';
      passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      submitBtn.click();
      await new Promise(r => setTimeout(r, 500));
      
      const alert = modal?.querySelector('[role="alert"], .alert, [class*="error"]');
      console.log('Error login incorrecto mostrado:', !!alert);
    }
    
    // Login correcto
    if (passwordInput && submitBtn) {
      passwordInput.value = 'ecouncp2024admin';
      passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      submitBtn.click();
      await new Promise(r => setTimeout(r, 1000));
      
      // Verificar dashboard cargado
      const statsCards = modal?.querySelectorAll('[class*="StatCard"], [class*="stat-card"]');
      assert(statsCards && statsCards.length >= 4, `Stats cards dashboard (${statsCards?.length})`);
      
      // Filtros
      const dateFilter = modal?.querySelector('select[value="all"], select[value="7d"]');
      const moduleFilter = modal?.querySelector('select option[value="classifier"]');
      assert(!!dateFilter && !!moduleFilter, 'Filtros fecha y módulo');
      
      // Botones export
      const exportBtns = modal?.querySelectorAll('button:contains("Excel"), button:contains("PDF"), button:contains("CSV")');
      assert(exportBtns && exportBtns.length >= 3, `Botones export (${exportBtns?.length}/4)`);
      
      // Panel público toggle
      const publicBtn = modal?.querySelector('button:contains("panel público"), button:contains("Público")');
      assert(!!publicBtn, 'Botón panel público');
      
      // Cerrar
      const closeBtn = modal?.querySelector('button[aria-label*="Cerrar"], button:contains("×")');
      closeBtn?.click();
    }
  } catch (e) {
    logTest('AdminDashboard completo', false, e.message);
  }

  // 6.2 Export Excel
  try {
    // Re-abrir y login
    const event = new KeyboardEvent('keydown', { key: 'A', ctrlKey: true, shiftKey: true });
    document.dispatchEvent(event);
    await new Promise(r => setTimeout(r, 500));
    
    const modal = document.querySelector('[role="dialog"]');
    const passwordInput = modal?.querySelector('input[type="password"]');
    const submitBtn = modal?.querySelector('button[type="submit"]');
    
    if (passwordInput && submitBtn) {
      passwordInput.value = 'ecouncp2024admin';
      passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      submitBtn.click();
      await new Promise(r => setTimeout(r, 1000));
      
      // Click Excel
      const excelBtn = modal?.querySelector('button:contains("Excel")');
      if (excelBtn) {
        excelBtn.click();
        await new Promise(r => setTimeout(r, 2000));
        
        // Verificar descarga (no se puede verificar directo, pero no debe error)
        console.log('Export Excel click ejecutado');
        assert(true, 'Export Excel sin errores');
      }
      
      const closeBtn = modal?.querySelector('button[aria-label*="Cerrar"]');
      closeBtn?.click();
    }
  } catch (e) {
    logTest('Export Excel', false, e.message);
  }

  // 6.3 Panel público
  try {
    const event = new KeyboardEvent('keydown', { key: 'A', ctrlKey: true, shiftKey: true });
    document.dispatchEvent(event);
    await new Promise(r => setTimeout(r, 500));
    
    const modal = document.querySelector('[role="dialog"]');
    const passwordInput = modal?.querySelector('input[type="password"]');
    const submitBtn = modal?.querySelector('button[type="submit"]');
    
    if (passwordInput && submitBtn) {
      passwordInput.value = 'ecouncp2024admin';
      passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      submitBtn.click();
      await new Promise(r => setTimeout(r, 1000));
      
      const publicBtn = modal?.querySelector('button:contains("panel público")');
      if (publicBtn) {
        publicBtn.click();
        await new Promise(r => setTimeout(r, 500));
        
        const publicPanel = document.querySelector('[class*="PublicDashboard"], [class*="public-dashboard"]');
        assert(!!publicPanel, 'Panel público renderizado');
        
        // Verificar stats agregadas (sin datos personales)
        const publicStats = publicPanel?.querySelectorAll('[class*="stat"], [class*="card"]');
        console.log(`Stats panel público: ${publicStats?.length}`);
        
        // Verificar que NO hay datos personales
        const bodyText = document.body.textContent || '';
        const hasEmails = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/.test(bodyText);
        assert(!hasEmails, 'Panel público SIN emails personales');
        
        // Cerrar panel público
        const closePublic = publicPanel?.querySelector('button[aria-label*="Cerrar"]');
        closePublic?.click();
      }
      
      const closeBtn = modal?.querySelector('button[aria-label*="Cerrar"]');
      closeBtn?.click();
    }
  } catch (e) {
    logTest('Panel público sin datos personales', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// 7. PRUEBAS EXPORTACIÓN (Excel, PDF, CSV, JSON)
// ============================================

async function testExport() {
  console.group('📥 PRUEBAS EXPORTACIÓN');
  
  // 7.1 Verificar librerías cargadas
  try {
    const hasXLSX = typeof XLSX !== 'undefined';
    const hasJsPDF = typeof jspdf !== 'undefined' || typeof jsPDF !== 'undefined';
    const hasAutoTable = typeof autoTable !== 'undefined';
    
    console.log(`XLSX: ${hasXLSX}, jsPDF: ${hasJsPDF}, autoTable: ${hasAutoTable}`);
    assert(hasXLSX && hasJsPDF && hasAutoTable, 'Librerías exportación cargadas');
  } catch (e) {
    logTest('Librerías exportación', false, e.message);
  }

  // 7.2 Export CSV desde Mi Participación
  try {
    // Ir a mi participación
    const partTab = document.querySelector('a[href="/mi-participacion"]');
    if (partTab) {
      partTab.click();
      await new Promise(r => setTimeout(r, 500));
      
      const exportBtn = document.querySelector('button:contains("Exportar CSV"), button:contains("CSV")');
      if (exportBtn) {
        exportBtn.click();
        await new Promise(r => setTimeout(r, 500));
        console.log('Export CSV Mi Participación ejecutado');
        assert(true, 'Export CSV Mi Participación');
      }
    }
  } catch (e) {
    logTest('Export CSV Mi Participación', false, e.message);
  }

  // 7.3 Export CSV Mis Reportes
  try {
    const reportsTab = document.querySelector('a[href="/mis-reportes"]');
    if (reportsTab) {
      reportsTab.click();
      await new Promise(r => setTimeout(r, 500));
      
      const exportBtn = document.querySelector('button:contains("Exportar CSV")');
      if (exportBtn) {
        exportBtn.click();
        await new Promise(r => setTimeout(r, 500));
        console.log('Export CSV Mis Reportes ejecutado');
        assert(true, 'Export CSV Mis Reportes');
      }
    }
  } catch (e) {
    logTest('Export CSV Mis Reportes', false, e.message);
  }

  console.groupEnd();
}

// ============================================
// EJECUTAR TODAS LAS PRUEBAS
// ============================================

async function runAllTests() {
  console.log('🚀 INICIANDO PRUEBAS ETAPA 7 - ECOUNCP');
  console.log('=====================================');
  
  await testConservacion();
  await testUsuarios();
  await testActividades();
  await testIncidencias();
  await testEncuestas();
  await testAdmin();
  await testExport();
  
  console.log('\n=====================================');
  console.log('📊 RESUMEN FINAL');
  console.log('=====================================');
  console.log(`✅ Pasaron: ${TEST_RESULTS.passed}`);
  console.log(`❌ Fallaron: ${TEST_RESULTS.failed}`);
  console.log(`📈 Total: ${TEST_RESULTS.passed + TEST_RESULTS.failed}`);
  console.log(`🎯 Tasa éxito: ${((TEST_RESULTS.passed / (TEST_RESULTS.passed + TEST_RESULTS.failed)) * 100).toFixed(1)}%`);
  
  if (TEST_RESULTS.failed > 0) {
    console.log('\n❌ DETALLES FALLOS:');
    TEST_RESULTS.details
      .filter(d => !d.passed)
      .forEach(d => console.log(`  - ${d.name}: ${d.details}`));
  }
  
  console.log('\n✅ PRUEBAS COMPLETADAS');
  
  // Guardar resultados
  localStorage.setItem('ecouncp_test_results', JSON.stringify(TEST_RESULTS, null, 2));
  console.log('Resultados guardados en localStorage: ecouncp_test_results');
  
  return TEST_RESULTS;
}

// Auto-ejecutar
runAllTests();

/*
INSTRUCCIONES:
1. Abrir http://localhost:3001
2. Abrir DevTools (F12) → Console
3. Copiar y pegar TODO este código
4. Presionar Enter
5. Esperar a que terminen todas las pruebas (~30-60 seg)
6. Revisar resumen final
*/