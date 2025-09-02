import {
  Scene,
  PerspectiveCamera,
  OrthographicCamera,
  AmbientLight,
  AxesHelper,
  Color,
  GridHelper,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  CanvasTexture,
  Mesh,
  MeshLambertMaterial,
  DoubleSide,
  BufferGeometryLoader,
  Float32BufferAttribute,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { Lut } from 'three/examples/jsm/math/Lut.js';

export default class Stage {
  static instance = null;

  static initialize(container) {
    if (!Stage.instance) {
      Stage.instance = new Stage(container);
    }
  }

  static destroy() {
    Stage.instance && Stage.instance.destroy();
  }

  constructor(container) {
    this.container = container;
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(this.width, this.height);

    this.container.appendChild(this.renderer.domElement);

    this.scene = new Scene();
    this.scene.background = new Color(0xffffff);

    this.uiScene = new Scene();

    this.lut = new Lut();

    this.createCameras();
    this.createLights();
    this.createControls();
    this.createSprite();
    this.createHelpers();

    this.mesh = new Mesh(
      undefined,
      new MeshLambertMaterial({
        side: DoubleSide,
        // wireframe: true,
        color: 0xf5f5f5,
        vertexColors: true,
      }),
    );
    this.scene.add(this.mesh);

    this.params = {
      colorMap: 'rainbow',
      // colorMap: 'cooltowarm',
      // colorMap: 'blackbody',
      // colorMap: 'grayscale'
    };
    this.loadModel();

    this.addListeners();
    this.handleWindowResize();
    this.loop();
  }

  createLights() {
    const ambientlight = new AmbientLight( 0x404040 ); // soft white light
    ambientlight.intensity = 50
    this.scene.add( ambientlight );
  }

  createCameras() {
    this.perpCamera = new PerspectiveCamera(60, this.width / this.height, 1, 100);
    this.perpCamera.position.set(0, 0, 10);
    this.scene.add(this.perpCamera);

    this.orthoCamera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.orthoCamera.position.set(0.5, 0, 1);
  }

  createSprite() {
    this.sprite = new Sprite(
      new SpriteMaterial({
        map: new CanvasTexture(this.lut.createCanvas()),
      }),
    );
    this.sprite.material.map.colorSpace = SRGBColorSpace;
    this.sprite.scale.x = 0.1;
    this.sprite.position.x = -0.5;
    this.uiScene.add(this.sprite);
  }

  createControls() {
    this.controls = new OrbitControls(this.perpCamera, this.renderer.domElement);
    this.controls.enableDamping = true; 
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 50;
  }

  updateColors() {
    this.lut.setColorMap(this.params.colorMap);

    this.lut.setMax(2000);
    this.lut.setMin(1000);

    const geometry = this.mesh.geometry;
    const pressures = geometry.attributes.pressure;
    const colors = geometry.attributes.color;
    const color = new Color();

    for (let i = 0; i < pressures.array.length; i++) {
      const colorValue = pressures.array[i];
      color.copy(this.lut.getColor(colorValue)).convertSRGBToLinear();
      colors.setXYZ(i, color.r, color.g, color.b);
    }

    colors.needsUpdate = true;

    const map = this.sprite.material.map;
    this.lut.updateCanvas(map.image);
    map.needsUpdate = true;
  }

  loadModel() {
    const loader = new BufferGeometryLoader();
    const that = this;
    loader.load('/examples/models/json/model60_T.json', function (geometry) {
      // geometry.center();
      geometry.computeVertexNormals();

      const colors = [];
      for (let i = 0, n = geometry.attributes.position.count; i < n; ++i) {
        colors.push(1, 1, 1);
      }

      geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
      that.mesh.geometry = geometry;
      that.updateColors();
      that.render();
    });
  }

  createHelpers() {
    const axesHelper = new AxesHelper(1);
    this.scene.add(axesHelper);

    const gridHelper = new GridHelper(20, 10);
    gridHelper.position.x = 10;
    gridHelper.position.z = -10;
    this.scene.add(gridHelper);
  }

  loop = () => {
    this.renderCallBack = requestAnimationFrame(this.loop);
    this.render();
    this.controls.update();
  };

  render() {
    this.renderer.clear();
    this.renderer.render(this.scene, this.perpCamera);
    this.renderer.render(this.uiScene, this.orthoCamera);
  }

  handleWindowResize = () => {
    this.renderer.setSize(this.width, this.height);
    this.perpCamera.aspect = this.width / this.height;
    this.perpCamera.updateProjectionMatrix();
  };

  destroy() {
    window.cancelAnimationFrame(this.renderCallBack);
    this.removeListeners();
  }

  addListeners() {
    window.addEventListener('resize', this.handleWindowResize, false);
  }

  removeListeners() {
    window.removeEventListener('resize', this.handleWindowResize);
  }
}
