(function (global) {
  "use strict";

  const { clamp, lerp, wrapAngle } = global.DLKMath;
  const T = global.DLKTextures;

  const VEHICLE_SPECS = {
    car: {
      id: "car",
      label: "Car",
      wheelBase: 2.55,
      trackWidth: 1.56,
      wheelRadius: 0.34,
      wheelWidth: 0.24,
      maxSpeed: 42,
      boostSpeed: 54,
      accel: 14,
      reverseAccel: 8,
      brakeDecel: 22,
      drag: 0.32,
      maxSteer: 0.56,
      steerRate: 2.8,
      grip: 9.5,
      camChaseDist: 6.4,
      camChaseHeight: 2.35,
      camFarDist: 10.2,
      camFarHeight: 3.6,
      hoodOffset: [0, 1.05, 0.85],
      cockpitOffset: [0.32, 1.18, 0.05],
    },
    bus: {
      id: "bus",
      label: "Bus",
      wheelBase: 5.2,
      trackWidth: 2.15,
      wheelRadius: 0.46,
      wheelWidth: 0.3,
      maxSpeed: 30,
      boostSpeed: 37,
      accel: 8.5,
      reverseAccel: 6,
      brakeDecel: 16,
      drag: 0.26,
      maxSteer: 0.52,
      steerRate: 2.0,
      grip: 7.5,
      camChaseDist: 11.4,
      camChaseHeight: 4.1,
      camFarDist: 16.2,
      camFarHeight: 5.6,
      hoodOffset: [0, 2.15, 4.1],
      cockpitOffset: [0.65, 2.35, 3.3],
    },
  };

  function createWheelMesh(radius, width) {
    const group = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1e2226,
      roughness: 0.9,
      flatShading: true,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5df,
      roughness: 0.35,
      metalness: 0.7,
      flatShading: true,
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x3b444c,
      roughness: 0.5,
    });

    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 14);
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    group.add(tire);

    const rimGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    group.add(rim);

    const capGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 8);
    capGeo.rotateZ(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, hubMat);
    group.add(cap);

    return group;
  }

  function buildCarModel() {
    const bodyGroup = new THREE.Group();
    const bodyTex = T.createCarLiveryTexture();

    const paintMat = new THREE.MeshStandardMaterial({
      map: bodyTex,
      roughness: 0.38,
      metalness: 0.22,
      flatShading: true,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1b2b36,
      roughness: 0.18,
      metalness: 0.65,
      flatShading: true,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x20252a,
      roughness: 0.78,
      flatShading: true,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3cc,
      emissiveIntensity: 0,
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0x7a1616,
      emissive: 0xff2222,
      emissiveIntensity: 0,
    });

    // Lower sculpted chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 4.1), paintMat);
    lower.position.set(0, 0.52, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    bodyGroup.add(lower);

    // Front sloped nose
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.26, 1.35), paintMat);
    hood.position.set(0, 0.74, 1.25);
    hood.rotation.x = 0.08;
    hood.castShadow = true;
    bodyGroup.add(hood);

    // Cabin roof & pillars
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 1.85), paintMat);
    cabin.position.set(0, 1.0, -0.15);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    // Slanted windshield & rear glass
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.14), glassMat);
    frontGlass.position.set(0, 0.99, 0.74);
    frontGlass.rotation.x = -0.46;
    bodyGroup.add(frontGlass);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.4, 0.14), glassMat);
    rearGlass.position.set(0, 0.98, -1.04);
    rearGlass.rotation.x = 0.55;
    bodyGroup.add(rearGlass);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.51, 0.36, 1.48), glassMat);
    sideGlass.position.set(0, 1.0, -0.15);
    bodyGroup.add(sideGlass);

    // Front grille & bumpers
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.2), trimMat);
    frontBumper.position.set(0, 0.32, 2.04);
    bodyGroup.add(frontBumper);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.2), trimMat);
    rearBumper.position.set(0, 0.33, -2.04);
    bodyGroup.add(rearBumper);

    // Rear low-poly spoiler lip
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.26), trimMat);
    spoiler.position.set(0, 0.85, -1.92);
    spoiler.castShadow = true;
    bodyGroup.add(spoiler);

    // Side mirrors
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.12), paintMat);
      m.position.set(s * 0.9, 0.86, 0.56);
      bodyGroup.add(m);
    }

    // Headlights & Taillights
    for (const s of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
      hl.position.set(s * 0.62, 0.58, 2.04);
      bodyGroup.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tailMat);
      tl.position.set(s * 0.6, 0.62, -2.04);
      bodyGroup.add(tl);
    }

    return { bodyGroup, headMat, tailMat };
  }

  function buildBusModel() {
    const bodyGroup = new THREE.Group();
    const liveryTex = T.createBusLiveryTexture();

    const bodyMat = new THREE.MeshStandardMaterial({
      map: liveryTex,
      roughness: 0.48,
      metalness: 0.1,
      flatShading: true,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1e8,
      roughness: 0.65,
      flatShading: true,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x16242f,
      roughness: 0.15,
      metalness: 0.65,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x22282e,
      roughness: 0.82,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3cc,
      emissiveIntensity: 0,
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0x7a1616,
      emissive: 0xff2222,
      emissiveIntensity: 0,
    });

    // Main coach hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.35, 9.0), bodyMat);
    hull.position.set(0, 1.56, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);

    // Slightly sloped front face
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.9, 0.4), bodyMat);
    nose.position.set(0, 0.95, 4.46);
    bodyGroup.add(nose);

    // Roof cap + AC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 8.75), roofMat);
    roof.position.set(0, 2.78, 0);
    roof.castShadow = true;
    bodyGroup.add(roof);

    for (const zOff of [-1.4, 1.6]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 1.65), roofMat);
      ac.position.set(0, 2.94, zOff);
      ac.castShadow = true;
      bodyGroup.add(ac);
    }

    // Panoramic windshield
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.1, 0.1), glassMat);
    windshield.position.set(0, 1.98, 4.49);
    windshield.rotation.x = -0.1;
    bodyGroup.add(windshield);

    // Amber destination LED strip above windshield
    const destMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
    });
    const dest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.08), destMat);
    dest.position.set(0, 2.6, 4.48);
    bodyGroup.add(dest);

    // Side passenger window band
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.41, 0.92, 7.8), glassMat);
    sideWin.position.set(0, 1.98, -0.18);
    bodyGroup.add(sideWin);

    // Window pillars along sides
    for (let z = -3.4; z <= 3.2; z += 1.32) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.43, 0.95, 0.12), roofMat);
      pillar.position.set(0, 1.98, z);
      bodyGroup.add(pillar);
    }

    // Bumpers & long coach mirrors
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.28, 0.26), trimMat);
    fBumper.position.set(0, 0.48, 4.55);
    bodyGroup.add(fBumper);

    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.28, 0.24), trimMat);
    rBumper.position.set(0, 0.48, -4.52);
    bodyGroup.add(rBumper);

    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), trimMat);
      m.position.set(s * 1.32, 1.85, 4.35);
      bodyGroup.add(m);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), headMat);
      hl.position.set(s * 0.85, 0.76, 4.62);
      bodyGroup.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.1), tailMat);
      tl.position.set(s * 0.9, 0.92, -4.52);
      bodyGroup.add(tl);
    }

    return { bodyGroup, headMat, tailMat };
  }

  class VehicleController {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;

      this.type = "car";
      this.spec = VEHICLE_SPECS.car;

      this.root = new THREE.Group();
      this.chassis = new THREE.Group();
      this.wheelsGroup = new THREE.Group();
      this.root.add(this.chassis);
      this.root.add(this.wheelsGroup);
      this.scene.add(this.root);

      this.wheels = [];
      this.headMat = null;
      this.tailMat = null;

      // Headlight SpotLights
      this.headlightsOn = false;
      this.manualLights = false;
      this.spotLeft = new THREE.SpotLight(0xfff4d6, 0, 75, Math.PI / 5, 0.45, 1.2);
      this.spotRight = new THREE.SpotLight(0xfff4d6, 0, 75, Math.PI / 5, 0.45, 1.2);
      this.targetLeft = new THREE.Object3D();
      this.targetRight = new THREE.Object3D();
      this.chassis.add(this.spotLeft);
      this.chassis.add(this.spotRight);
      this.chassis.add(this.targetLeft);
      this.chassis.add(this.targetRight);
      this.spotLeft.target = this.targetLeft;
      this.spotRight.target = this.targetRight;

      // Physics state
      this.pos = new THREE.Vector3();
      this.vel = new THREE.Vector3();
      this.heading = 0;
      this.speed = 0;
      this.forwardSpeed = 0;
      this.steerAngle = 0;
      this.wheelSpin = 0;
      this.pitch = 0;
      this.roll = 0;
      this.distanceMeters = 0;
      this.autodrive = false;
      this.braking = false;

      this.setVehicleType("car");
    }

    setVehicleType(typeKey) {
      const spec = VEHICLE_SPECS[typeKey] || VEHICLE_SPECS.car;
      this.type = spec.id;
      this.spec = spec;

      // Clear previous chassis meshes (keep spotlights)
      for (let i = this.chassis.children.length - 1; i >= 0; i--) {
        const ch = this.chassis.children[i];
        if (ch !== this.spotLeft && ch !== this.spotRight && ch !== this.targetLeft && ch !== this.targetRight) {
          this.chassis.remove(ch);
        }
      }
      while (this.wheelsGroup.children.length > 0) {
        this.wheelsGroup.remove(this.wheelsGroup.children[0]);
      }
      this.wheels = [];

      const built = this.type === "bus" ? buildBusModel() : buildCarModel();
      this.chassis.add(built.bodyGroup);
      this.headMat = built.headMat;
      this.tailMat = built.tailMat;

      // Position spotlights for Car vs Bus
      const hlZ = this.type === "bus" ? 4.55 : 2.05;
      const hlY = this.type === "bus" ? 0.85 : 0.65;
      const hlX = this.type === "bus" ? 0.85 : 0.62;
      this.spotLeft.position.set(-hlX, hlY, hlZ);
      this.spotRight.position.set(hlX, hlY, hlZ);
      this.targetLeft.position.set(-hlX * 0.7, hlY - 1.4, hlZ + 22);
      this.targetRight.position.set(hlX * 0.7, hlY - 1.4, hlZ + 22);

      // 4 wheels around wheelbase center
      const halfWB = spec.wheelBase * 0.5;
      const halfTR = spec.trackWidth * 0.5;
      const wheelSpecs = [
        { x: -halfTR, z: halfWB, front: true },
        { x: halfTR, z: halfWB, front: true },
        { x: -halfTR, z: -halfWB, front: false },
        { x: halfTR, z: -halfWB, front: false },
      ];

      for (const ws of wheelSpecs) {
        const holder = new THREE.Group();
        const mesh = createWheelMesh(spec.wheelRadius, spec.wheelWidth);
        holder.add(mesh);
        holder.position.set(ws.x, spec.wheelRadius, ws.z);
        this.wheelsGroup.add(holder);
        this.wheels.push({
          holder,
          mesh,
          front: ws.front,
          localX: ws.x,
          localZ: ws.z,
        });
      }

      this._syncLights();
    }

    setHeadlights(on, isManual = false) {
      if (!isManual && this.manualLights) return;
      if (isManual) this.manualLights = true;
      this.headlightsOn = !!on;
      this._syncLights();
    }

    _syncLights() {
      const intensity = this.headlightsOn ? 2.4 : 0;
      this.spotLeft.intensity = intensity;
      this.spotRight.intensity = intensity;
      if (this.headMat) {
        this.headMat.emissiveIntensity = this.headlightsOn ? 1.4 : 0;
      }
      if (this.tailMat) {
        this.tailMat.emissiveIntensity = this.braking ? 1.5 : this.headlightsOn ? 0.45 : 0;
      }
    }

    placeOnNode(node) {
      if (!node) return;
      this.pos.set(node.x, node.y + 0.04, node.z);
      this.heading = node.angle || 0;
      this.vel.set(0, 0, 0);
      this.speed = 0;
      this.forwardSpeed = 0;
      this.steerAngle = 0;
      this.pitch = 0;
      this.roll = 0;
      this.root.position.copy(this.pos);
      this.root.rotation.set(0, this.heading, 0);
      this.chassis.rotation.set(0, 0, 0);
    }

    resetToRoad() {
      const near = this.world.queryNearestRoad(this.pos.x, this.pos.z);
      const node = near.node || this.world.getStartNode();
      this.placeOnNode(node);
    }

    update(dt, inputState) {
      const spec = this.spec;
      let throttle = 0;
      let steerCmd = 0;
      let braking = false;
      let handbrake = !!inputState.handbrake;
      let boost = !!inputState.boost;

      if (inputState.forward) throttle += 1;
      if (inputState.backward) throttle -= 1;
      if (inputState.left) steerCmd += 1;
      if (inputState.right) steerCmd -= 1;

      if (this.autodrive) {
        if (Math.abs(steerCmd) > 0 || throttle < 0 || handbrake) {
          this.autodrive = false;
        } else {
          const curIdx = this.world.vehicleNodeIndex;
          const lookNode =
            this.world.getNode(curIdx + 3) || this.world.getNode(curIdx + 1);
          if (lookNode) {
            const dx = lookNode.x - this.pos.x;
            const dz = lookNode.z - this.pos.z;
            const desiredAngle = Math.atan2(dx, dz);
            const err = wrapAngle(desiredAngle - this.heading);
            steerCmd = clamp(err * 2.1, -1, 1);
            const targetSpd = this.type === "bus" ? 17 : 22;
            throttle = this.forwardSpeed < targetSpd ? 0.65 : 0.1;
          }
        }
      }

      // Speed-sensitive steering limit so highway cruising feels smooth
      const spdFactor = clamp(Math.abs(this.forwardSpeed) / spec.maxSpeed, 0, 1);
      const effectiveMaxSteer = spec.maxSteer * lerp(1.0, 0.42, spdFactor);
      const targetSteer = steerCmd * effectiveMaxSteer;
      this.steerAngle = lerp(
        this.steerAngle,
        targetSteer,
        1 - Math.exp(-spec.steerRate * 4.5 * dt)
      );

      // Forward & lateral axes
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      const rightX = Math.cos(this.heading);
      const rightZ = -Math.sin(this.heading);

      let fwdVel = this.vel.x * fwdX + this.vel.z * fwdZ;
      let latVel = this.vel.x * rightX + this.vel.z * rightZ;

      const topSpd = boost ? spec.boostSpeed : spec.maxSpeed;
      const accelForce = boost ? spec.accel * 1.45 : spec.accel;

      if (throttle > 0) {
        if (fwdVel < -1.0) {
          braking = true;
          fwdVel = Math.min(0, fwdVel + spec.brakeDecel * dt);
        } else {
          fwdVel = Math.min(topSpd, fwdVel + throttle * accelForce * dt);
        }
      } else if (throttle < 0) {
        if (fwdVel > 1.0) {
          braking = true;
          fwdVel = Math.max(0, fwdVel - spec.brakeDecel * dt);
        } else {
          fwdVel = Math.max(-12, fwdVel + throttle * spec.reverseAccel * dt);
        }
      } else {
        // Gentle rolling resistance
        const dragAmt = spec.drag * Math.abs(fwdVel) * dt + 0.55 * dt;
        if (Math.abs(fwdVel) <= dragAmt) fwdVel = 0;
        else fwdVel -= Math.sign(fwdVel) * dragAmt;
      }

      if (handbrake) {
        braking = true;
        const hbDecel = spec.brakeDecel * 1.15 * dt;
        if (Math.abs(fwdVel) <= hbDecel) fwdVel = 0;
        else fwdVel -= Math.sign(fwdVel) * hbDecel;
      }

      // Bicycle turning kinematics blended with tire lateral grip
      if (Math.abs(fwdVel) > 0.15 && Math.abs(this.steerAngle) > 0.001) {
        const turnRadius = spec.wheelBase / Math.tan(this.steerAngle);
        const angularVel = fwdVel / turnRadius;
        this.heading = wrapAngle(this.heading + angularVel * dt);
      }

      // Damp lateral slip (slightly looser when handbraking)
      const gripRate = handbrake ? spec.grip * 0.35 : spec.grip;
      latVel *= Math.exp(-gripRate * dt);

      const nFwdX = Math.sin(this.heading);
      const nFwdZ = Math.cos(this.heading);
      const nRightX = Math.cos(this.heading);
      const nRightZ = -Math.sin(this.heading);

      this.vel.x = nFwdX * fwdVel + nRightX * latVel;
      this.vel.z = nFwdZ * fwdVel + nRightZ * latVel;

      const stepDx = this.vel.x * dt;
      const stepDz = this.vel.z * dt;
      this.pos.x += stepDx;
      this.pos.z += stepDz;
      this.distanceMeters += Math.hypot(stepDx, stepDz);

      this.forwardSpeed = fwdVel;
      this.speed = Math.hypot(this.vel.x, this.vel.z);

      // 4-point ground height sampling for smooth terrain following + pitch/roll
      const halfWB = spec.wheelBase * 0.5;
      const halfTR = spec.trackWidth * 0.5;
      const hFL = this.world.sampleGround(
        this.pos.x + nFwdX * halfWB - nRightX * halfTR,
        this.pos.z + nFwdZ * halfWB - nRightZ * halfTR
      ).y;
      const hFR = this.world.sampleGround(
        this.pos.x + nFwdX * halfWB + nRightX * halfTR,
        this.pos.z + nFwdZ * halfWB + nRightZ * halfTR
      ).y;
      const hRL = this.world.sampleGround(
        this.pos.x - nFwdX * halfWB - nRightX * halfTR,
        this.pos.z - nFwdZ * halfWB - nRightZ * halfTR
      ).y;
      const hRR = this.world.sampleGround(
        this.pos.x - nFwdX * halfWB + nRightX * halfTR,
        this.pos.z - nFwdZ * halfWB + nRightZ * halfTR
      ).y;

      const avgY = (hFL + hFR + hRL + hRR) * 0.25;
      this.pos.y = lerp(this.pos.y, avgY, 1 - Math.exp(-18 * dt));

      const groundPitch = Math.atan2((hRL + hRR) * 0.5 - (hFL + hFR) * 0.5, spec.wheelBase);
      const groundRoll = Math.atan2((hFL + hRL) * 0.5 - (hFR + hRR) * 0.5, spec.trackWidth);
      const accelPitch = clamp(-throttle * 0.024, -0.04, 0.04);
      const cornerRoll = clamp(-this.steerAngle * spdFactor * 0.14, -0.1, 0.1);

      this.pitch = lerp(this.pitch, groundPitch + accelPitch, 1 - Math.exp(-10 * dt));
      this.roll = lerp(this.roll, groundRoll + cornerRoll, 1 - Math.exp(-10 * dt));

      this.root.position.copy(this.pos);
      this.root.rotation.set(0, this.heading, 0);
      this.chassis.rotation.set(this.pitch, 0, this.roll);

      // Update 4 articulated wheels
      this.wheelSpin += (fwdVel * dt) / spec.wheelRadius;
      for (const w of this.wheels) {
        w.holder.rotation.y = w.front ? this.steerAngle : 0;
        w.mesh.rotation.x = this.wheelSpin;
      }

      if (this.braking !== braking) {
        this.braking = braking;
        this._syncLights();
      }
    }
  }

  global.DLKVehicles = {
    VEHICLE_SPECS,
    VehicleController,
  };
})(typeof window !== "undefined" ? window : globalThis);
