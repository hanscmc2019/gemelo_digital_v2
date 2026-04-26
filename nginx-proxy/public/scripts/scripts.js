function jsonToFormUrlEncoded(json) {
    return Object.keys(json)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(json[key]))
        .join('&');
}


/*    
    (function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
        (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
            m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
    })(window,document,'script','../../www.google-analytics.com/analytics.js','ga');

    ga('create', 'UA-4625583-2', 'webapplayers.com');
    ga('send', 'pageview');
*/
/**
 * Llama a la API mostrando un modal de carga y, en caso de error,
 * un mensaje dentro del mismo modal. El modal se elimina automáticamente al final.
 *
 * @param {Object} config
 * @param {string} config.method       // ruta o endpoint (p.ej. 'usuarios')
 * @param {string} [config.base]       // URL base (por defecto '/nodered/api/')
 * @param {Object} [config.params]     // params para GET o body para POST
 * @param {boolean} [config.post=false]// true=POST, false=GET
 * @param {number} [config.timeout=5000] // ms antes de abortar
 * @param {Function} [config.ok]       // callback(data) en éxito
 * @param {Function} [config.fail]     // callback(errorInfo) en fallo
 * @returns {Promise<any>}
 */
async function callAPI({
  method,
  base = 'api/',
  params = {},
  post = false,
  timeout = 5000,
  ok,
  fail
}) {
    // 1) Crear y montar el modal
    const container = document.createElement('div');
    container.id = 'api-modal';
    Object.assign(container.style, {
        position: 'fixed', top:0, left:0, width:'100%', height:'100%',
        display:'flex', alignItems:'center', justifyContent:'center',
        background: 'rgba(0,0,0,0.5)', zIndex: 9999,
        flexDirection: 'column', color:'#fff', fontSize:'1.2em'
    });
    container.innerHTML = `
        <div id="api-modal-spinner" class="btn btn-w-md btn-success"><i class="fa fa-spinner fa-spin"></i> Cargando…</div>
        <div id="api-modal-error"  class="btn btn-w-md btn-danger" style="margin-top:1em; display:none; max-width:80%; text-align:left;"></div>
    `;
    document.body.appendChild(container);
 
    let methodcrypt;

    for(let mc of __MAINDOCUMENT.activepage.sources){
        //log(mc)
        if(mc.source==method)methodcrypt=mc.sourcecrypt; 
    }


    // 2) Construir URL
    let url = (base.endsWith('/') ? base : base + '/') + methodcrypt;

    if (!post) {
        const qs = new URLSearchParams(params).toString();
        if (qs) url += '?' + qs;
    }


    // 3) Preparar AbortController + timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);


    try {        
        if(!methodcrypt){
            throw new Error("Servicio "+method+" no existe");
        }
    
     
        // 4) Hacer fetch
        const resp = await fetch(url, {
            method: post ? 'POST' : 'GET',
            //headers: post ? { 'Content-Type':'application/json' } : {},
            //headers:{'Accept': 'application/json'},
            headers: {
                ...(post ? { 'Content-Type': 'application/json' } : {}),
                    'Authorization': methodcrypt
            },
            body: post ? JSON.stringify(params) : undefined,
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!resp.ok) {
            let body;
            try { body = await resp.json(); }
            catch { body = await resp.text(); }
            const err = new Error(`HTTP ${resp.status}`);
            err.status = resp.status;
            err.body = body;
            throw err;
        }

        const data = await resp.json();
        if (typeof ok === 'function') ok(data);
        return data;

    } catch (err) {
        

        clearTimeout(timeoutId);
        // Formatear mensaje de error
        const isTimeout = err.name === 'AbortError';
        const errorDiv = container.querySelector('#api-modal-error');
        const spinner = container.querySelector('#api-modal-spinner');
        spinner.style.display = 'none';
        errorDiv.style.display = 'block';

        if (isTimeout) {
            errorDiv.textContent = 'Se agotó el tiempo de espera. Intenta de nuevo más tarde.';
        } else if (Array.isArray(err.body)) {
            // array de warnings
            errorDiv.innerHTML = `<ul>${err.body.map(e => `<li>${e.message}</li>`).join('')}</ul>`;
        } else {
            errorDiv.textContent = typeof err.body === 'string'
            ? err.body
            : JSON.stringify(err.body)||err;
        }

        if (typeof fail === 'function') {
            try {
                fail({ message: err.message, status: err.status, body: err.body });
            } catch (e) {
                console.error('Error en callback fail:', e);
            }
        }

        // Esperar un par de segundos para que el usuario lea el error
        await new Promise(res => setTimeout(res, 3000));
        throw err;

    } finally {
        // 5) Eliminar el modal
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    }
}


/**
 * Llama a la API mostrando un modal de carga y, en caso de error,
 * un mensaje dentro del mismo modal. Si noshowwait=true, NO muestra modal.
 *
 * @param {Object} config
 * @param {string} config.method
 * @param {string} [config.base='api/']
 * @param {Object} [config.params={}]
 * @param {boolean} [config.post=false]
 * @param {number} [config.timeout=5000]
 * @param {Function} [config.ok]
 * @param {Function} [config.fail]
 * @param {boolean} [config.noshowwait=false] // nuevo parámetro
 */
async function callAPI({
    method,
    base = 'api/',
    params = {},
    post = false,
    timeout = 5000,
    ok,
    fail,
    noshowwait = false
  }) {
  
    // --------------------------------------------------------------
    // 1) Crear modal SOLO si noshowwait=false
    // --------------------------------------------------------------
    let container = null;
  
    if (!noshowwait) {
      container = document.createElement('div');
      container.id = 'api-modal';
      Object.assign(container.style, {
        position: 'fixed', top:0, left:0, width:'100%', height:'100%',
        display:'flex', alignItems:'center', justifyContent:'center',
        background: 'rgba(0,0,0,0.5)', zIndex: 9999,
        flexDirection: 'column', color:'#fff', fontSize:'1.2em'
      });
      container.innerHTML = `
        <div id="api-modal-spinner" class="btn btn-w-md btn-success">
          <i class="fa fa-spinner fa-spin"></i> Cargando…
        </div>
        <div id="api-modal-error" class="btn btn-w-md btn-danger"
             style="margin-top:1em; display:none; max-width:80%; text-align:left;"></div>
      `;
      document.body.appendChild(container);
    }
  
    // --------------------------------------------------------------
    // 2) Encontrar método encriptado
    // --------------------------------------------------------------
    let methodcrypt;
    for (let mc of __MAINDOCUMENT.activepage.sources) {
      if (mc.source === method) methodcrypt = mc.sourcecrypt;
    }
  
    // --------------------------------------------------------------
    // 3) Construir URL
    // --------------------------------------------------------------
    let url = (base.endsWith('/') ? base : base + '/') + methodcrypt;
    if (!post) {
      const qs = new URLSearchParams(params).toString();
      if (qs) url += '?' + qs;
    }
  
    // --------------------------------------------------------------
    // 4) AbortController + timeout
    // --------------------------------------------------------------
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
  
    try {
      // --------------------------------------------------------------
      // 5) Ejecutar fetch
      // --------------------------------------------------------------
      const resp = await fetch(url,{
        method: post ? 'POST' : 'GET',
        headers: {
          ...(post ? { 'Content-Type': 'application/json' } : {}),
          'Authorization': methodcrypt
        },
        body: post ? JSON.stringify(params) : undefined,
        signal: controller.signal
      });
  
      clearTimeout(timeoutId);
  
      if (!resp.ok) {
        let body;
        try { body = await resp.json(); }
        catch { body = await resp.text(); }
        const err = new Error(`HTTP ${resp.status}`);
        err.status = resp.status;
        err.body = body;
        throw err;
      }
  
      const data = await resp.json();
      if (typeof ok === 'function') ok(data);
      return data;
  
    } catch (err) {
      clearTimeout(timeoutId);
  
      // ----------------------------------------
      // Mostrar error SOLO si noshowwait=false
      // ----------------------------------------
      if (!noshowwait && container) {
        const isTimeout = err.name === 'AbortError';
        const errorDiv = container.querySelector('#api-modal-error');
        const spinner = container.querySelector('#api-modal-spinner');
        spinner.style.display = 'none';
        errorDiv.style.display = 'block';
  
        if (isTimeout) {
          errorDiv.textContent = 'Se agotó el tiempo de espera.';
        } else if (Array.isArray(err.body)) {
          errorDiv.innerHTML = `<ul>${err.body.map(e => `<li>${e.message}</li>`).join('')}</ul>`;
        } else {
          errorDiv.textContent = typeof err.body === 'string'
            ? err.body
            : JSON.stringify(err.body);
        }
  
        // Dejar visible 3s
        await new Promise(res => setTimeout(res, 3000));
      }
  
      // Callback de error
      if (typeof fail === 'function') {
        try {
          fail({ message: err.message, status: err.status, body: err.body });
        } catch(e){
          console.error("Error en fail():", e);
        }
      }
  
      throw err;
  
    } finally {
      // ----------------------------------------
      // Eliminar modal SOLO si se creó
      // ----------------------------------------
      if (!noshowwait && container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
    }
  }
  

// Convierte el File en Base64
function fileToBase64(file) {
return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject('Error leyendo el archivo');
    reader.onload  = () => resolve(reader.result); 
    reader.readAsDataURL(file);
});
}


String.prototype.replaceAll = function(search, replacement) {
    var target = this;
    target=target.split(search);
    target=target.join(replacement);
    return target;
}

String.prototype.rdstr=function() {
    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let resultado = '';
    for (let i = 0; i < 20; i++) {
        const indiceAleatorio = Math.floor(Math.random() * caracteres.length);
        resultado += caracteres[indiceAleatorio];
    }
    return resultado;
}


String.prototype.qs=function() {
    var target = this;
    return document.querySelector(target)     
}

function generarDatoAleatorio(arg) {

  var n={
    "lorem":function(len) {
      const palabras = ['lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do'];
      let resultado = [];
      for (let i = 0; i < len; i++) {
        resultado.push(palabras[Math.floor(Math.random() * palabras.length)]);
      }
      return resultado.join(' ');
    },
    "ip":function(){
      return Array(4).fill(0).map(() => Math.floor(Math.random() * 256)).join('.');
    },
    "number":function(len) {
      let num = '';
      for (let i = 0; i < len; i++) {
        num += Math.floor(Math.random() * 10);
      }
      return num;
    },
    "date":function(){
      const start = new Date(2000, 0, 1);
      const end = new Date();
      const fecha = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
      return fecha.toISOString().split('T')[0]; // formato yyyy-mm-dd
    }
  }

    var tipo=arg.split(":")[0]||"lorem";
    var len=arg.split(":")[1]||10;

    return n[tipo](len);
   
}

function isNumber(value) {
    return typeof value === 'number' && isFinite(value);
}

function sum(data,column){
    var value=0;
    for(x in data){
        var val=parseFloat(data[x][column])        
        if(!isNumber(val))continue
        value+=val;
    }
    return value.toFixed(2)
}

function log(){
    for(var x=0;x<arguments.length;x++){
        console.log(arguments[x])
    }
}

function def(val){
    return (typeof(val)=="undefined"||val==null)?0:1 //<-- true existe
}

function nvl(val){
    return (val==null)?1:0 //<-- true existe
}

const options = {
    year:   'numeric',
    month:  '2-digit',
    day:    '2-digit',
    hour:   '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    //timeZoneName: 'short'   // incluye indicativo de zona si lo deseas
    };


// ¿Es un array de objetos “puros”?
function isArrayOfObjects(arr) {
  return Array.isArray(arr)
    && arr.length > 0
    && arr.every(item => item !== null && typeof item === 'object' && item.constructor === Object);
}

// ¿Es un array de valores primitivos?
function isArrayOfPrimitives(arr) {
  return Array.isArray(arr)
    && arr.length > 0
    && arr.every(item => Object(item) !== item);
}

function videoplay0(htmlNode) {
 

    // Estado interno
    let datafile = [];               // Ahora será un arreglo de objetos: { src: 'url', polylines: [ [x,y,w,z], ... ] }
    let cache = [];
    let cacheTimestamps = [];
    let cacheDuration = 10000;       // 10 segundos
    let isPlaying = false;
    let currentImageIndex = 0;
    let videointerval;
    let hideControlsTimeout;

    // Elementos del DOM (se asignarán tras inyectar el HTML)
    let imgElement, slider, playButton, overlay, timeDisplay,
        fullscreenButton, videoContainer, canvas, ctx;

    // Inserta HTML y CSS dinámicamente
    htmlNode.innerHTML=(
        `<style>
            #video-container    { position: relative; width: 100%; height: 100%; cursor: pointer; overflow: hidden; }
            #image              { width: 100%; height: 100%; display: block; }
            #overlayCanvas      { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
            #overlay            { position: absolute; top: 0; left: 0; right: 0; bottom: 0;
                                  display: flex; justify-content: space-between; align-items: center;
                                  flex-direction: column; padding: 10px; }
            .controls          { display: flex; justify-content: space-between; align-items: center;
                                  width: 100%; padding: 5px; }
            #timeDisplay        { color: white; font-size: 16px; }
            #slider             { width: 80%; margin: 10px 0; }
            #playButton         { padding: 10px 20px; font-size: 16px; cursor: pointer;
                                  color: #fff; background-color: #007bff; border: none; border-radius: 5px; }
            #fullscreenButton   { padding: 10px 20px; font-size: 16px; cursor: pointer;
                                  color: #fff; background-color: #28a745; border: none; border-radius: 5px; }
         </style>
         <div id="video-container">
             <img id="image" src="" alt="Imagen simulando video">
             <canvas id="overlayCanvas"></canvas>
             <div id="overlay">
                 <div class="controls">
                     <div id="timeDisplay">00:00 / 00:00</div>
                     <button id="fullscreenButton">Pantalla Completa</button>
                 </div>
                 <div class="controls">
                     <input type="range" id="slider" min="0" max="100" value="0">
                     <button id="playButton">Play</button>
                 </div>
             </div>
         </div>`);

    // Referencias a los elementos recién creados
    imgElement        = htmlNode.querySelector('#image');
    slider            = htmlNode.querySelector('#slider');
    playButton        = htmlNode.querySelector('#playButton');
    overlay           = htmlNode.querySelector('#overlay');
    timeDisplay       = htmlNode.querySelector('#timeDisplay');
    fullscreenButton  = htmlNode.querySelector('#fullscreenButton');
    videoContainer    = htmlNode.querySelector('#video-container');
    canvas            = htmlNode.querySelector('#overlayCanvas');
    ctx               = canvas.getContext('2d');

    // Ajustar tamaño del canvas para que coincida con la imagen
    function resizeCanvas() {
        const rect = imgElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
    }
    // Llamar resizeCanvas cuando la imagen cargue y al cambiar tamaño de ventana
    imgElement.addEventListener('load', () => {
        resizeCanvas();
        drawPolylines(); 
    });
    window.addEventListener('resize', () => {
        if (imgElement.src) {
            resizeCanvas();
            drawPolylines();
        }
    });

    // Carga una imagen y, luego de renderizar, dibuja las polilíneas
    function loadImage(index) {
        //console.log(index,datafile[index])
        const currentTime = Date.now();
        // Verificar caché específico por índice
        if (
            cache[index] &&
            cacheTimestamps[index] &&
            (currentTime - cacheTimestamps[index] < cacheDuration)
        ) {
            imgElement.src = cache[index];
            console.log('Cargando desde caché:', cache[index]);
        } else {
            const imgSrc = datafile[index].src;
            imgElement.src = imgSrc;
            cache[index] = imgSrc;
            cacheTimestamps[index] = currentTime;
            console.log('Cargando desde fuente:', imgSrc);
        }
        // El dibujo de polilíneas se hará dentro del listener de 'load' de la imagen
    }

    function drawPolylines() {
        //return
        // Limpiar el canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Obtener arreglo de rectángulos para la imagen actual
        // Cada elemento ahora es [x, y, w, h]: 
        //   x, y = coordenadas de la esquina superior izquierda
        //   w, h = ancho y alto del rectángulo
       
        //console.log(currentImageIndex)
        const rectangles = datafile[currentImageIndex]?.polylines || [];
       // console.log(rectangles[0])
        
        //if(rectangles[0]==0) return;
        //if (Array.isArray(rectangles)) return;

        //if(rectangles[0]=0) return;
        if (!rectangles.length) return;
        if (rectangles==[0,0,1,1]) return;
        

        ctx.strokeStyle = 'red';
        ctx.lineWidth = 2;


        console.log("pinto variables",rectangles)
        
        //if (!Array.isArray(rectangles) || rectangles.length === 0 || rectangles[0]===0) return;

        //if (Array.isArray(rectangles) ) return;
        var rectangles2 = [rectangles]; 
        //rectangles.forEach(([x, y, w, h]) => {
          rectangles2.forEach(rect => {
        // ✅ validación defensiva:
        if (!Array.isArray(rect) || rect.length < 4) {
            console.log("Rectángulo inválido, no iterable:", rect);
            return;
        }

        let [x, y, w, h] = rect;
        
            w = w - x;
            h = h - y;

            const scaleX = canvas.width / imgElement.naturalWidth;
            const scaleY = canvas.height / imgElement.naturalHeight;

            // Coordenadas y dimensiones escaladas
            const rectX = x * scaleX;
            const rectY = y * scaleY;
            const rectW = w * scaleX;
            const rectH = h * scaleY;

            // Dibujar el rectángulo
            ctx.beginPath();
            ctx.strokeRect(rectX, rectY, rectW, rectH);
        });
        
         
            
    }

    // Actualiza la visualización de tiempo y duración
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    function updateTimeDisplay() {
        const fps = 1;                              // Asumimos 5 imágenes/segundo => 0.2 s por frame
        const frameDuration = 1 / fps;              // segundos por frame
        const totalTime = datafile.length * frameDuration;
        const currentTime = currentImageIndex * frameDuration;
        const formattedCurrentTime = formatTime(currentTime);
        const formattedTotalTime = formatTime(totalTime);
        timeDisplay.textContent = `${formattedCurrentTime} / ${formattedTotalTime}`;
    }

    // Avanza un cuadro: actualiza índice, slider, carga imagen y dibuja polilíneas
    function avanzarCuadro() {
        
        currentImageIndex = (currentImageIndex + 1) % datafile.length;
        slider.value = (currentImageIndex / datafile.length) * 100;
        loadImage(currentImageIndex);
        updateTimeDisplay();
        // El dibujo de polilíneas vendrá en 'load' de la imagen
    }

    // Función para iniciar reproducción
    function playVideo() {
        isPlaying = true;
        playButton.textContent = 'Stop';
        const intervalMs = 1000; // 200 ms => 5 fps
        videointerval = setInterval(avanzarCuadro, intervalMs);
    }
    // Función para detener reproducción
    function stopVideo() {
        if (videointerval) {
            clearInterval(videointerval);
            videointerval = undefined;
        }
        isPlaying = false;
        playButton.textContent = 'Play';
    }

    this.stop=function(){
      stopVideo()
    }

    // Oculta controles tras 5 s de inactividad del mouse
    function hideControls() {
        clearTimeout(hideControlsTimeout);
        hideControlsTimeout = setTimeout(() => {
            overlay.style.visibility = 'hidden';
        }, 5000);
    }

    // Eventos de usuario
    playButton.addEventListener('click', () => {
        if (isPlaying) {
            stopVideo();
        } else {
            playVideo();
        }
    });
    slider.addEventListener('input', () => {
        const newIndex = Math.floor((slider.value / 100) * datafile.length);
        currentImageIndex = newIndex;
        loadImage(currentImageIndex);
        updateTimeDisplay();
    });
    fullscreenButton.addEventListener('click', () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
            fullscreenButton.textContent = "Pantalla Completa";
        } else {
            videoContainer.requestFullscreen();
            fullscreenButton.textContent = "Salir de Pantalla Completa";
        }
    });
    videoContainer.addEventListener('mousemove', () => {
        overlay.style.visibility = 'visible';
        hideControls();
    });

    var fieldsList={}
    var gData=[];

    function fields(who){    
        gData=who.series[0].fields;
        var f={},n=0
        for(var x in gData){
            fieldsList[ gData[x].name ]=x
        }
        //console.log(fieldsList)
    }

    function getdata(name,index){
        return gData[fieldsList[name]].values[index]
    }
    // Método público para actualizar datos (imagen + polilíneas)
    this.update = function(data,url,coords) {
      /*
        fields(data);
        var datafull=[]
        //asumes que tienes por lo menos un elemento
        for(var x in gData[0].values){
            var polyline;
            polyline=getdata(coords,x)||"0,0,1,1"
            //if(polyline=="null")polyline="0,0,1,1"
            polyline=eval("["+polyline+"]");
            console.log(polyline)
            //if (Array.isArray(polyline)) {
            datafull.push({
                src: getdata(url,x),
                polylines: polyline
            })
            //}
        }

      */
        var datafull=[]
        for(var x in data){
          datafull.push({
                src: data[x][url],
                polylines: data[x][coords]
          })

        }

        //log(datafull)
        
        //console.log(datafull)
        clearInterval(videointerval);
        videointerval = undefined;
        // Se espera data = [ { src: 'url', polylines: [ [x,y,w,z], ... ] }, ... ]
        //if (Array.isArray(datafull) && datafull.length > 0) {
            stopVideo();
            // Reiniciar caché e índices
            cache = [];
            cacheTimestamps = [];
            datafile = datafull;
            isPlaying = false;
            playButton.textContent = 'Play';
            videointerval = undefined;
            currentImageIndex = 0;
            updateTimeDisplay();
            loadImage(0);
        //}
    };

    return this;
}


function videoplay(htmlNode) {
    // Estado interno
    let datafile = [];               // Ahora será un arreglo de objetos: { src: 'url', polylines: [ [x,y,w,z], ... ] }
    let cache = [];
    let cacheTimestamps = [];
    let cacheDuration = 10000;       // 10 segundos
    let isPlaying = false;
    let currentImageIndex = 0;
    let videointerval;
    let hideControlsTimeout;

    // Elementos del DOM (se asignarán tras inyectar el HTML)
    let imgElement, slider, playButton, overlay, timeDisplay,
        fullscreenButton, videoContainer, canvas, ctx;

    // Inserta HTML y CSS dinámicamente
    htmlNode.innerHTML =
        `<style>
            #video-container    { position: relative; width: 100%; height: 100%; cursor: pointer; overflow: hidden; }
            #image              { width: 100%; height: 100%; display: block; }
            #overlayCanvas      { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
            #overlay            { position: absolute; top: 0; left: 0; right: 0; bottom: 0;
                                  display: flex; justify-content: space-between; align-items: center;
                                  flex-direction: column; padding: 10px; }
            .controls          { display: flex; justify-content: space-between; align-items: center;
                                  width: 100%; padding: 5px; }
            #timeDisplay        { color: white; font-size: 16px; }
            #slider             { width: 80%; margin: 10px 0; }
            #playButton         { padding: 10px 20px; font-size: 16px; cursor: pointer;
                                  color: #fff; background-color: #007bff; border: none; border-radius: 5px; }
            #fullscreenButton   { padding: 10px 20px; font-size: 16px; cursor: pointer;
                                  color: #fff; background-color: #28a745; border: none; border-radius: 5px; }
         </style>
         <div id="video-container">
             <img id="image" src="" alt="Imagen simulando video">
             <canvas id="overlayCanvas"></canvas>
             <div id="overlay">
                 <div class="controls">
                     <div id="timeDisplay">00:00 / 00:00</div>
                     <button id="fullscreenButton">Pantalla Completa</button>
                 </div>
                 <div class="controls">
                     <input type="range" id="slider" min="0" max="100" value="0">
                     <button id="playButton">Play</button>
                 </div>
             </div>
         </div>`;

    // Referencias a los elementos recién creados
    imgElement        = htmlNode.querySelector('#image');
    slider            = htmlNode.querySelector('#slider');
    playButton        = htmlNode.querySelector('#playButton');
    overlay           = htmlNode.querySelector('#overlay');
    timeDisplay       = htmlNode.querySelector('#timeDisplay');
    fullscreenButton  = htmlNode.querySelector('#fullscreenButton');
    videoContainer    = htmlNode.querySelector('#video-container');
    canvas            = htmlNode.querySelector('#overlayCanvas');
    ctx               = canvas.getContext('2d');

    // Ajustar tamaño del canvas para que coincida con la imagen
    function resizeCanvas() {
        const rect = imgElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
    }
    // Llamar resizeCanvas cuando la imagen cargue y al cambiar tamaño de ventana
    imgElement.addEventListener('load', () => {
        resizeCanvas();
        drawPolylines(); 
    });
    window.addEventListener('resize', () => {
        if (imgElement.src) {
            resizeCanvas();
            drawPolylines();
        }
    });



    // Carga una imagen y, luego de renderizar, dibuja las polilíneas
    function loadImage(index) {
        const currentTime = Date.now();
        // Verificar caché específico por índice
        if (
            cache[index] &&
            cacheTimestamps[index] &&
            (currentTime - cacheTimestamps[index] < cacheDuration)
        ) {
            imgElement.src = cache[index];
            //console.log('Cargando desde caché:', cache[index]);
        } else {
            const imgSrc = datafile[index].src;
            imgElement.src = imgSrc;
            cache[index] = imgSrc;
            cacheTimestamps[index] = currentTime;
            //console.log('Cargando desde fuente:', imgSrc);
        }
        // El dibujo de polilíneas se hará dentro del listener de 'load' de la imagen
    }

    function drawPolylines() {
        
        // Limpiar el canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Obtener arreglo de rectángulos para la imagen actual
        // Cada elemento ahora es [x, y, w, h]: 
        //   x, y = coordenadas de la esquina superior izquierda
        //   w, h = ancho y alto del rectángulo
       

        //console.log(currentImageIndex)
        const rectangles = datafile[currentImageIndex]?.polylines || [];
       // console.log(rectangles[0])
        
        //if(rectangles[0]==0) return;
        //if (Array.isArray(rectangles)) return;

        //if(rectangles[0]=0) return;
        if (!rectangles.length) return;
        if (rectangles==[0,0,1,1]) return;
        

        ctx.strokeStyle = 'red';
        ctx.lineWidth = 2;
        ctx.lineWidth = 2;
        ctx.font = '10px sans-serif';
        ctx.fillStyle = 'yellow';
        ctx.textBaseline = 'top';
        ctx.lineJoin = 'round';
    
        //if (!Array.isArray(rectangles) || rectangles.length === 0 || rectangles[0]===0) return;

        if (!isArrayOfPrimitives(rectangles)&&!isArrayOfObjects(rectangles)) return;

        //console.log("rectngulo",rectangles)

        var rectangles2 = [rectangles]; 

        if (isArrayOfObjects(rectangles)) {
            rectangles2 = rectangles; 
        };
/*
        log([
            "types array=>",
            isArrayOfPrimitives(rectangles2),
            rectangles2
        ])
*///
        //var rectangles2 = [rectangles]; 

        //rectangles.forEach(([x, y, w, h]) => {
        rectangles2.forEach(rect => {

            //log("nuevo lugar",rect)
            //return
            // ✅ validación defensiva:
            /*
            if (!Array.isArray(rect) || rect.length < 4) {
                console.log("Rectángulo inválido, no iterable:", rect);
                return;
            }*/
            var newrect=rect
            var label="";
            
            //if(typeof(rect)=="object") newrect=rect.coords
            ctx.strokeStyle = 'red';

            var coordsplate=[]

            if(!isArrayOfPrimitives(rectangles)) {
                newrect=rect.coords
                label=rect.categoria+"("+rect.accuracy_obj+"%)"
                label+=((rect.plate)?",Placa:"+rect.plate:"");
                label+=((rect.colorupper)?",Uc:"+rect.colorupper:"")
                label+=((rect.colorlower)?",Lc:"+rect.colorlower:"")


                //label+=((rect.plate)?",Placa"+rect.plate:"")
                //label+=((rect.plate)?",Placa"+rect.plate:"")
/*
                label=(rect.categoria||'')+
                ',UC:'+(rect.colorupper||'')+
                ',LC:'+(rect.cololower||'')+
                ',PLACA:'+(rect.plate||'')
*/
                if( (rect.plate||'')!="")
                    ctx.strokeStyle = 'green';
                if( rect.coordsplate){
                    coordsplate=rect.coordsplate
                }
            }            
            let [x, y, w, h] = newrect;
        
            w = w - x;
            h = h - y;

            const scaleX = canvas.width / imgElement.naturalWidth;
            const scaleY = canvas.height / imgElement.naturalHeight;

            // Coordenadas y dimensiones escaladas
            const rectX = x * scaleX;
            const rectY = y * scaleY;
            const rectW = w * scaleX;
            const rectH = h * scaleY;

            // Dibujar el rectángulo
            ctx.beginPath();
            ctx.strokeRect(rectX, rectY, rectW, rectH);

            if(coordsplate.length>1){
                [x, y, w, h] = coordsplate;
            
                w = w - x;
                h = h - y;

                const scaleX = canvas.width / imgElement.naturalWidth;
                const scaleY = canvas.height / imgElement.naturalHeight;

                // Coordenadas y dimensiones escaladas
                const lrectX = x * scaleX;
                const lrectY = y * scaleY;
                const lrectW = w * scaleX;
                const lrectH = h * scaleY;

                // Dibujar el rectángulo
                ctx.strokeStyle = 'yellow';
                ctx.beginPath();
                ctx.strokeRect(rectX+lrectX, rectY+lrectY, lrectW, lrectH);
            }
/*
            if (label) {
                // Medir ancho del texto para dibujar fondo semitransparente (opcional)
                const metrics = ctx.measureText(label);
                const padding = 4;
                const textW = metrics.width + padding * 2;
                const textH = parseInt(ctx.font, 10) + padding * 2;

                // Fondo semitransparente
                ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.fillRect(rectX, rectY - textH, textW, textH);

                // Texto encima
                ctx.fillStyle = 'white';
                ctx.fillText(label, rectX + padding, rectY - textH + padding);
            }
*/
            if (label) {
                // Separar en líneas
                const lines = label.split(',').map(l => l.trim());

                const padding = 4;
                let maxWidth = 0;
                let lineHeight = parseInt(ctx.font, 10) + padding; // Altura por línea

                // Calcular ancho máximo de las líneas
                lines.forEach(line => {
                    const metrics = ctx.measureText(line);
                    if (metrics.width > maxWidth) {
                        maxWidth = metrics.width;
                    }
                });

                const textW = maxWidth + padding * 2;
                const textH = lineHeight * lines.length + padding; // altura total

                // Fondo semitransparente
                ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.fillRect(rectX, rectY, textW, textH);

                // Texto encima (cada línea debajo de otra)
                ctx.fillStyle = 'white';
                
                lines.forEach((line, i) => {
                    ctx.fillText(line, rectX + padding, (rectY+3) + (i) * lineHeight);
                });
            }

        });
        
        const polyregion = datafile[currentImageIndex]?.polyregion;
        //log(polyregion)
        if (Array.isArray(polyregion) && polyregion.length) {
            // Escala basada en el tamaño actual del canvas vs el tamaño nativo de la imagen
            const sX = (imgElement && imgElement.naturalWidth)  ? (canvas.width  / imgElement.naturalWidth)  : 1;
            const sY = (imgElement && imgElement.naturalHeight) ? (canvas.height / imgElement.naturalHeight) : 1;

            polyregion.forEach(poly => {
                if (!poly || !poly.points) return;

                // Acepta tanto [[x,y], ...] como [x1,y1,x2,y2,...]
                let pts = poly.points;
                if (Array.isArray(pts) && pts.length && typeof pts[0] === 'number' && pts.length % 2 === 0) {
                    const tmp = [];
                    for (let i = 0; i < pts.length; i += 2) tmp.push([pts[i], pts[i + 1]]);
                    pts = tmp;
                }
                if (!Array.isArray(pts) || pts.length < 3) return; // mínimo triángulo

                // ¿Están normalizados 0..1? (opcional)
                const allUnit = pts.every(p =>
                    Array.isArray(p) &&
                    p.length >= 2 &&
                    p[0] >= 0 && p[0] <= 1 &&
                    p[1] >= 0 && p[1] <= 1
                );

                // Si son normalizados, escalar directo a canvas; si no, usar relación natural→canvas
                const scalePoint = ([px, py]) => {
                    if (allUnit) return [px * canvas.width, py * canvas.height];
                    return [px * sX, py * sY];
                };

                // Dibujo
                ctx.beginPath();
                const [mX, mY] = scalePoint(pts[0]);
                ctx.moveTo(mX, mY);

                for (let i = 1; i < pts.length; i++) {
                    const [lx, ly] = scalePoint(pts[i]);
                    ctx.lineTo(lx, ly);
                }
                ctx.closePath();

                // Relleno (sombreado)
                if (poly.fillColor) {
                    ctx.fillStyle = poly.fillColor;
                    ctx.fill();
                } else {
                    // Valor por defecto: una sombra sutil si no especifican fillColor
                    ctx.fillStyle = 'rgba(0,0,0,0.25)';
                    ctx.fill();
                }

                // Trazo
                ctx.lineWidth = poly.lineWidth || 2;
                ctx.strokeStyle = poly.lineColor || 'red';
                ctx.stroke();
            });
        }
         
            
    }

    function drawRegion(rectangles2){
        const poly = datafile[currentImageIndex]?.polyregion ;
        log(poly)
        if(poly) return;
        ctx.beginPath();
        ctx.moveTo(poly.points[0][0], poly.points[0][1]);
        for (let i = 1; i < poly.points.length; i++) {
            ctx.lineTo(poly.points[i][0], poly.points[i][1]);
        }
        ctx.closePath();

        // Relleno
        if (poly.fillColor) {
            ctx.fillStyle = poly.fillColor;
            ctx.fill();
        }
        // Borde
        ctx.lineWidth = poly.lineWidth || 2;
        ctx.strokeStyle = poly.lineColor || 'red';
        ctx.stroke();
    }


    // Actualiza la visualización de tiempo y duración
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    function updateTimeDisplay() {
        const fps = 1;                              // Asumimos 5 imágenes/segundo => 0.2 s por frame
        const frameDuration = 1 / fps;              // segundos por frame
        const totalTime = datafile.length * frameDuration;
        const currentTime = currentImageIndex * frameDuration;
        const formattedCurrentTime = formatTime(currentTime);
        const formattedTotalTime = formatTime(totalTime);
        timeDisplay.textContent = `${formattedCurrentTime} / ${formattedTotalTime}`;
    }

    // Avanza un cuadro: actualiza índice, slider, carga imagen y dibuja polilíneas
    function avanzarCuadro() {
        
        currentImageIndex = (currentImageIndex + 1) % datafile.length;
        slider.value = (currentImageIndex / datafile.length) * 100;
        loadImage(currentImageIndex);
        updateTimeDisplay();
        // El dibujo de polilíneas vendrá en 'load' de la imagen
    }

    // Función para iniciar reproducción
    function playVideo() {
        isPlaying = true;
        playButton.textContent = 'Stop';
        const intervalMs = 1000; // 200 ms => 5 fps
        videointerval = setInterval(avanzarCuadro, intervalMs);
    }
    // Función para detener reproducción
    function stopVideo() {
        if (videointerval) {
            clearInterval(videointerval);
            videointerval = undefined;
        }
        isPlaying = false;
        playButton.textContent = 'Play';
    }

    this.stop=function(){
      stopVideo()
    }
    this.play=function(){
      playVideo()
    }
    // Oculta controles tras 5 s de inactividad del mouse
    function hideControls() {
        clearTimeout(hideControlsTimeout);
        hideControlsTimeout = setTimeout(() => {
            overlay.style.visibility = 'hidden';
        }, 5000);
    }

    // Eventos de usuario
    playButton.addEventListener('click', () => {
        if (isPlaying) {
            stopVideo();
        } else {
            playVideo();
        }
    });
    slider.addEventListener('input', () => {
        const newIndex = Math.floor((slider.value / 100) * datafile.length);
        currentImageIndex = newIndex;
        loadImage(currentImageIndex);
        updateTimeDisplay();
    });
    fullscreenButton.addEventListener('click', () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
            fullscreenButton.textContent = "Pantalla Completa";
        } else {
            videoContainer.requestFullscreen();
            fullscreenButton.textContent = "Salir de Pantalla Completa";
        }
    });
    videoContainer.addEventListener('mousemove', () => {
        overlay.style.visibility = 'visible';
        hideControls();
    });


    // Método público para actualizar datos (imagen + polilíneas)
    this.update = function(data,url,coords,polyregion) {
           
        log(data)
        var datafull=[]
        for(var x in data){
            var polys=null 
            if(typeof(coords)!="undefined"){
                if(Array.isArray(data[x][coords])){
                    polys=data[x][coords]
                    //log("polys",polys)
                }else{
                if(typeof(data[x][coords])=="string")
                    polys=data[x][coords].split(",")
                }
            }
            datafull.push({
                src: data[x][url],
                polylines: polys,
                polyregion: polyregion||null
            })

        }

        //log(datafull)
        
        //console.log(datafull)
        clearInterval(videointerval);
        videointerval = undefined;
        // Se espera data = [ { src: 'url', polylines: [ [x,y,w,z], ... ] }, ... ]
        //if (Array.isArray(datafull) && datafull.length > 0) {
        stopVideo();
        // Reiniciar caché e índices
        cache = [];
        cacheTimestamps = [];
        datafile = datafull;
        isPlaying = false;
        playButton.textContent = 'Play';
        videointerval = undefined;
        currentImageIndex = 0;
        updateTimeDisplay();
        loadImage(0);
        //}
    };

    return this;
}


function makemenu(thisdocument){
    var config=thisdocument.config;
    var active="";
    if(thisdocument.activepage){     
        active=thisdocument.activepage.file;
    }
    var htmlmenu = '';
    var nn = 0;
    for (var s of config) {
        if(!s["file"] && !s["list"]){
            htmlmenu+='<li class="nav-category">'+s["title"]+'</li>';
        }else if(s["file"] && !s["list"]){
            if(active==s["file"]){
                pagetitle=s["title"];
                pageicon=((s["icon"])?s["icon"]:"");
                pagetitlesmall=((s["small"])?s["small"]:"");
                htmlmenu+='<li class="active"><a  href="/'+s["filecrypt"]+'">'+s["title"]+'</a></li>';
            }else{
                htmlmenu+='<li ><a  href="/'+s["filecrypt"]+'">'+s["title"]+'</a></li>';
            }
        }else{
            nn++;            
            var sm='<li class="@active">'+
            '<a  href="#menu_'+nn+'" data-toggle="collapse" aria-expanded="false">'+
            s["title"]+
            '<span class="sub-nav-icon"> <i class="stroke-arrow"></i> </span>'+
            '</a>'+
            '<ul id="menu_'+nn+'" class="nav nav-second collapse @in">';            
            for (var ss of s["list"]) {    
                if(active==ss["file"]){
                    sm=sm.replace("@active","active");
                    sm=sm.replace("@in","in");
                    sm+='<li class="active" ><a href="/'+ss["filecrypt"]+'" >'+ss["title"]+'</a></li>';
                    pagetitle=ss["title"];
                    pagetitlesmall=(ss["small"]?ss["small"]:"");
                    pageicon=(ss["icon"]?ss["icon"]:"");
                }else{
                    sm+='<li><a href="/'+ss["filecrypt"]+'" >'+ss["title"]+'</a></li>';
                }
            

            }
            sm+='</ul></li>';
            htmlmenu+=sm;                
        }  
        
        
    }

    htmlmenu+='<li class="nav-category">APPS</li>';
    
    config=thisdocument.appslist;

    for (var s in config) {         
        if(config[s]["nocryptname"]){
            htmlmenu+='<li ><a  target="_blank" href="./'+config[s]["name"]+'/">  '+(config[s]["title"])+'</a></li>';
            continue;
        }
        htmlmenu+='<li ><a  target="_blank" href="./apps/'+s+'/">  '+(config[s]["title"])+'</a></li>';
    }

    return htmlmenu;    
}  

