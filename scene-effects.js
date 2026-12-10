import { cameraTour, colorGrade, ferrisWheel, haze, landmarks, sceneLooks } from "./config.js?v=9";

export function createCameraTour(C, viewer, initialView) {
  const { keyframes, minimumAspectRatio, openingHoldSeconds } = cameraTour;
  const duration = keyframes.reduce((sum, frame) => sum + frame.seconds, 0);
  const target = new C.Cartesian3();
  const offset = new C.HeadingPitchRange();

  return (seconds) => {
    const sinceHold = Math.max(0, seconds - openingHoldSeconds);
    const introSeconds = initialView?.seconds ?? 0;
    const inIntro = sinceHold < introSeconds;
    let elapsed = inIntro ? sinceHold : (sinceHold - introSeconds) % duration;
    let index = 0;
    while (elapsed >= keyframes[index].seconds) {
      elapsed -= keyframes[index].seconds;
      index++;
    }
    const from = inIntro ? initialView : keyframes[index];
    const to = inIntro ? keyframes[0] : keyframes[(index + 1) % keyframes.length];
    const t = elapsed / from.seconds;
    const weight = t * t * (3 - 2 * t);
    const lerp = (key) => C.Math.lerp(from[key], to[key], weight);
    const turn = C.Math.toRadians(index === keyframes.length - 1
      ? to.heading + 360 - from.heading : to.heading - from.heading);
    const { clientWidth, clientHeight } = viewer.scene.canvas;
    const aspect = Math.max(1, clientWidth) / Math.max(1, clientHeight);

    C.Cartesian3.fromDegrees(lerp("longitude"), lerp("latitude"), lerp("height"), undefined, target);
    offset.heading = C.Math.zeroToTwoPi(C.Math.toRadians(from.heading) + turn * weight);
    offset.pitch = C.Math.toRadians(lerp("pitch"));
    offset.range = lerp("range") * Math.max(1, minimumAspectRatio / aspect);
    viewer.camera.lookAt(target, offset);
  };
}

export function createFerrisWheel(C, scene) {
  const { longitude, latitude, baseHeight, hubHeight, radius, faceBearingDegrees, gondolas, periodSeconds } = ferrisWheel;
  const enu = C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(longitude, latitude, baseHeight));
  const bearing = C.Math.toRadians(faceBearingDegrees + 90);
  const position = (across, height, depth = 0, result = new C.Cartesian3()) =>
    C.Matrix4.multiplyByPoint(enu, new C.Cartesian3(
      Math.sin(bearing) * across + Math.cos(bearing) * depth,
      Math.cos(bearing) * across - Math.sin(bearing) * depth,
      height,
    ), result);
  const lines = scene.primitives.add(new C.PolylineCollection());
  const pods = scene.primitives.add(new C.PointPrimitiveCollection());
  const glow = (color, glowPower) => C.Material.fromType("PolylineGlow", {
    color: C.Color.fromCssColorString(color), glowPower,
  });

  const rim = Array.from({ length: 97 }, (_, index) => {
    const angle = index * C.Math.TWO_PI / 96;
    return position(radius * Math.cos(angle), hubHeight + radius * Math.sin(angle));
  });
  const day = sceneLooks.day.wheel;
  const rimMaterial = glow(day.rim, day.glowPower);
  lines.add({ positions: rim, width: 6, material: rimMaterial });
  const hub = position(0, hubHeight);
  for (const side of [-1, 1]) {
    lines.add({
      positions: [position(-19, 0, side * 9), hub, position(19, 0, side * 9)],
      width: 4,
      material: glow("#d67ca9", 0.12),
    });
  }

  const spokesMaterial = glow("#ffb5d4", 0.12);
  const spokes = Array.from({ length: gondolas }, () => lines.add({ width: 2, material: spokesMaterial }));
  const cabins = Array.from({ length: gondolas }, () => pods.add({
    pixelSize: 8,
    outlineWidth: 1,
    scaleByDistance: new C.NearFarScalar(300, 1.15, 2200, 0.55),
  }));
  const bulbs = Array.from({ length: gondolas }, () => pods.add({
    show: false,
    pixelSize: 7,
    outlineWidth: 2,
  }));

  const rotate = (seconds) => {
    const rotation = (seconds % periodSeconds) * C.Math.TWO_PI / periodSeconds;
    for (let index = 0; index < gondolas; index++) {
      const angle = index * C.Math.TWO_PI / gondolas + rotation;
      const tip = position(radius * Math.cos(angle), hubHeight + radius * Math.sin(angle));
      spokes[index].positions = [hub, tip];
      cabins[index].position = tip;
      // Offset the lights slightly inside the rim so the cabins remain visible.
      const bulbRadius = radius - 3;
      bulbs[index].position = position(bulbRadius * Math.cos(angle), hubHeight + bulbRadius * Math.sin(angle));
    }
  };
  function setLook({ rim, glowPower, cabins: colors, outline, bulbs: bulbColors }) {
    rimMaterial.uniforms.color = C.Color.fromCssColorString(rim);
    rimMaterial.uniforms.glowPower = glowPower;
    const cabinColors = colors.map((color) => C.Color.fromCssColorString(color));
    const outlineColor = C.Color.fromCssColorString(outline);
    for (const [index, cabin] of cabins.entries()) {
      cabin.color = cabinColors[index % 3 === 0 ? 0 : 1];
      cabin.outlineColor = outlineColor;
    }
    const lights = bulbColors?.map((color) => C.Color.fromCssColorString(color));
    for (const [index, bulb] of bulbs.entries()) {
      bulb.show = Boolean(lights);
      if (lights) {
        const color = lights[index % lights.length];
        bulb.color = color;
        bulb.outlineColor = color.withAlpha(0.35);
      }
    }
  }
  rotate(0);
  return { rotate, setLook };
}

export function createLandmarkLabels(C, viewer) {
  const labels = landmarks.map(({
    name, longitude, latitude, height, fontSize = 14,
    distanceScale = [350, 1, 2400, 0.55], displayDistance,
  }) => viewer.entities.add({
    position: C.Cartesian3.fromDegrees(longitude, latitude, height),
    label: {
      text: name,
      font: `600 ${fontSize}px sans-serif`,
      fillColor: C.Color.WHITE,
      outlineColor: C.Color.fromCssColorString("#51213d"),
      outlineWidth: 3,
      style: C.LabelStyle.FILL_AND_OUTLINE,
      showBackground: true,
      backgroundColor: C.Color.fromCssColorString("#fff4d4e6"),
      backgroundPadding: new C.Cartesian2(6, 4),
      verticalOrigin: C.VerticalOrigin.BOTTOM,
      scaleByDistance: new C.NearFarScalar(...distanceScale),
      distanceDisplayCondition: displayDistance === undefined
        ? undefined : new C.DistanceDisplayCondition(0, displayDistance),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  }));
  return (visible) => {
    for (const label of labels) label.show = visible;
    viewer.scene.requestRender();
  };
}

export function configureSceneEffects(C, scene) {
  const opening = cameraTour.keyframes[0];
  const enu = C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(opening.longitude, opening.latitude));
  scene.fog.enabled = true;
  scene.fog.renderable = false;
  scene.fog.density = haze.density;
  const hazeStage = scene.postProcessStages.add(new C.PostProcessStage({
    uniforms: {
      hazeColor: C.Color.fromCssColorString(sceneLooks.day.hazeColor),
      hazeNear: haze.near,
      hazeFar: haze.far,
      hazeOpacity: haze.opacity,
    },
    fragmentShader: `
      uniform sampler2D colorTexture;
      uniform sampler2D depthTexture;
      uniform vec4 hazeColor;
      uniform float hazeNear;
      uniform float hazeFar;
      uniform float hazeOpacity;
      in vec2 v_textureCoordinates;
      void main() {
        vec4 color = texture(colorTexture, v_textureCoordinates);
        float depth = texture(depthTexture, v_textureCoordinates).r;
        vec4 eye = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth);
        float distanceFromCamera = length(eye.xyz / eye.w);
        float fog = depth > 0.0 && depth < 1.0
          ? smoothstep(hazeNear, hazeFar, distanceFromCamera) * hazeOpacity : 0.0;
        out_FragColor = vec4(mix(color.rgb, hazeColor.rgb, fog), color.a);
      }
    `,
  }));

  const gradeStage = scene.postProcessStages.add(new C.PostProcessStage({
    name: "pastel-color-grade",
    uniforms: {
      shadowLift: colorGrade.lift,
      saturation: colorGrade.saturation,
      contrast: colorGrade.contrast,
      strength: colorGrade.strength,
    },
    fragmentShader: `
      uniform sampler2D colorTexture;
      uniform float shadowLift;
      uniform float saturation;
      uniform float contrast;
      uniform float strength;
      in vec2 v_textureCoordinates;
      void main() {
        vec4 color = texture(colorTexture, v_textureCoordinates);
        float luma = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
        float shadows = 1.0 - smoothstep(0.0, 0.72, luma);
        vec3 graded = mix(vec3(luma), color.rgb, saturation);
        graded = mix(graded, vec3(1.0), shadowLift * shadows);
        graded = mix(vec3(0.5), graded, contrast);
        out_FragColor = vec4(mix(color.rgb, clamp(graded, 0.0, 1.0), strength), color.a);
      }
    `,
  }));
  gradeStage.enabled = colorGrade.enabled;

  return (mode) => {
    const { light, backgroundColor, hazeColor, hazeOpacity = haze.opacity } = sceneLooks[mode];
    const direction = C.Matrix4.multiplyByPointAsVector(
      enu, new C.Cartesian3(light.east, light.north, light.up), new C.Cartesian3(),
    );
    scene.light = new C.DirectionalLight({
      direction, color: C.Color.fromCssColorString(light.color), intensity: light.intensity,
    });
    scene.backgroundColor = C.Color.fromCssColorString(backgroundColor);
    hazeStage.uniforms.hazeColor = C.Color.fromCssColorString(hazeColor);
    hazeStage.uniforms.hazeOpacity = hazeOpacity;
    scene.requestRender();
  };
}
