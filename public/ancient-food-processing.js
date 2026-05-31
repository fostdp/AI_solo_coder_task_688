const AncientFoodProcessing = (function() {
    'use strict';

    class ProcessingParams {
        constructor(config = {}) {
            this.materialType = config.materialType || 'soybean';
            this.millWeight = config.millWeight || 50;
            this.waterSpeed = config.waterSpeed || 30;
            this.materialFeedRate = config.materialFeedRate || 10;
            this.temperature = config.temperature || 25;
        }

        get weightFactor() {
            return this.millWeight / 50;
        }

        get waterFactor() {
            return this.waterSpeed / 30;
        }

        get waterMaterialRatio() {
            return this.waterSpeed / this.materialFeedRate;
        }
    }

    class ProcessingState {
        constructor() {
            this.time = 0;
            this.fineness = 0;
            this.yieldRate = 0;
            this.pulpVolume = 0;
            this.viscosity = 0;
            this.waterContent = 0;
            this.waterMaterialRatio = 0;
            this.millEfficiency = 1;
            this.mixEfficiency = 1;
            this.particleSizeDistribution = { d10: 0, d50: 0, d90: 0 };
        }

        reset() {
            this.time = 0;
            this.fineness = 0;
            this.yieldRate = 0;
            this.pulpVolume = 0;
            this.viscosity = 0;
            this.waterContent = 0;
            this.waterMaterialRatio = 0;
            this.millEfficiency = 1;
            this.mixEfficiency = 1;
            this.particleSizeDistribution = { d10: 0, d50: 0, d90: 0 };
        }

        toJSON() {
            return {
                time: this.time,
                fineness: this.fineness,
                yield_rate: this.yieldRate,
                pulp_volume: this.pulpVolume,
                viscosity: this.viscosity,
                water_content: this.waterContent,
                water_material_ratio: this.waterMaterialRatio,
                mill_efficiency: this.millEfficiency,
                mix_efficiency: this.mixEfficiency,
                particle_d10: this.particleSizeDistribution.d10,
                particle_d50: this.particleSizeDistribution.d50,
                particle_d90: this.particleSizeDistribution.d90
            };
        }
    }

    class GrindingModule {
        constructor() {
            this.name = '碾磨模块';
            this.grindingEnergy = 0;
            this.specificEnergy = 0;
        }

        calculateGrindRate(params, wearState) {
            const baseGrindRate = 0.05;
            const weightEffect = params.weightFactor;
            const wearEffect = 1 - wearState.wearLevel * 0.003;
            return baseGrindRate * weightEffect * wearEffect;
        }

        calculateFineness(time, params, wearState, psd) {
            const baseFineness = time * 2;
            const weightEffect = params.weightFactor;
            const wearEffect = 1 - wearState.wearLevel * 0.002;
            return Math.min(200, baseFineness * weightEffect * wearEffect);
        }

        calculateParticleSizeDistribution(fineness, wearState) {
            const baseD50 = 150 - fineness * 0.6;
            const wearEffect = 1 + wearState.wearLevel * 0.003;
            const d50 = Math.max(10, baseD50 * wearEffect);
            return {
                d10: d50 * 0.3,
                d50: d50,
                d90: d50 * 2.5
            };
        }

        calculateSpecificEnergy(fineness, params) {
            return (fineness / 100) * params.weightFactor * 10;
        }

        update(deltaTime, params, wearState, state) {
            const grindRate = this.calculateGrindRate(params, wearState);
            this.grindingEnergy += grindRate * deltaTime / 1000;
            
            state.fineness = this.calculateFineness(state.time, params, wearState);
            state.particleSizeDistribution = this.calculateParticleSizeDistribution(state.fineness, wearState);
            this.specificEnergy = this.calculateSpecificEnergy(state.fineness, params);
            state.millEfficiency = 1 - wearState.wearLevel * 0.005;
            
            return grindRate;
        }
    }

    class MixingModule {
        constructor() {
            this.name = '混合模块';
            this.mixIndex = 0;
            this.homogeneity = 0;
        }

        calculateWaterContent(time, params) {
            return Math.min(90, 40 + params.waterFactor * 30);
        }

        calculateWaterMaterialRatio(params) {
            return params.waterMaterialRatio;
        }

        calculateViscosity(waterContent, fineness) {
            const baseViscosity = 10;
            const waterEffect = Math.exp(-0.06 * (waterContent - 60));
            const finenessEffect = 1 + (fineness / 200) * 0.5;
            return Math.max(5, Math.min(200, baseViscosity * waterEffect * finenessEffect));
        }

        calculateYieldRate(time, params, viscosity) {
            const wmr = params.waterMaterialRatio;
            const wmrEffect = this.getYieldRateByWMR(wmr);
            
            const baseRate = time * 1.5;
            const weightEffect = 0.8 + params.weightFactor * 0.2;
            const viscosityEffect = Math.exp(-0.015 * (viscosity - 50));
            const waterEffect = 0.3 + params.waterFactor * 0.7;
            
            return Math.min(95, baseRate * weightEffect * viscosityEffect * waterEffect * wmrEffect);
        }

        getYieldRateByWMR(wmr) {
            const wmrCurve = [
                { wmr: 1, yieldFactor: 0.3 },
                { wmr: 2, yieldFactor: 0.5 },
                { wmr: 3, yieldFactor: 0.75 },
                { wmr: 4, yieldFactor: 0.9 },
                { wmr: 5, yieldFactor: 1.0 },
                { wmr: 6, yieldFactor: 1.05 },
                { wmr: 8, yieldFactor: 1.08 },
                { wmr: 10, yieldFactor: 1.0 }
            ];
            
            if (wmr <= wmrCurve[0].wmr) return wmrCurve[0].yieldFactor;
            if (wmr >= wmrCurve[wmrCurve.length - 1].wmr) return wmrCurve[wmrCurve.length - 1].yieldFactor;
            
            for (let i = 0; i < wmrCurve.length - 1; i++) {
                if (wmr >= wmrCurve[i].wmr && wmr <= wmrCurve[i + 1].wmr) {
                    const t = (wmr - wmrCurve[i].wmr) / (wmrCurve[i + 1].wmr - wmrCurve[i].wmr);
                    return wmrCurve[i].yieldFactor + t * (wmrCurve[i + 1].yieldFactor - wmrCurve[i].yieldFactor);
                }
            }
            return 1;
        }

        getFinenessByWMR(wmr, baseFineness) {
            const wmrFactor = Math.max(0.6, Math.min(1.2, 1 - (wmr - 5) * 0.03));
            return baseFineness * wmrFactor;
        }

        calculateMixIndex(time, params) {
            const baseMix = 1 - Math.exp(-time * params.waterFactor * 0.1);
            return Math.min(1, baseMix);
        }

        calculateHomogeneity(mixIndex, fineness) {
            return Math.min(100, mixIndex * 80 + (fineness / 200) * 20);
        }

        update(deltaTime, params, state) {
            state.waterContent = this.calculateWaterContent(state.time, params);
            state.waterMaterialRatio = this.calculateWaterMaterialRatio(params);
            state.viscosity = this.calculateViscosity(state.waterContent, state.fineness);
            state.yieldRate = this.calculateYieldRate(state.time, params, state.viscosity);
            
            state.fineness = this.getFinenessByWMR(state.waterMaterialRatio, state.fineness);
            
            this.mixIndex = this.calculateMixIndex(state.time, params);
            this.homogeneity = this.calculateHomogeneity(this.mixIndex, state.fineness);
            state.mixEfficiency = this.mixIndex;
            
            if (deltaTime > 0) {
                state.pulpVolume += 0.01 * params.waterFactor * (deltaTime / 1000) * 60;
            }
        }
    }

    class WearModule {
        constructor() {
            this.name = '磨损模块';
            this.wearLevel = 0;
            this.totalWear = 0;
            this.particlesShed = 0;
            this.wearParticles = [];
        }

        calculateWearRate(params) {
            const baseWearRate = 0.002;
            const weightEffect = Math.pow(params.weightFactor, 2);
            const timeEffect = 1 + this.wearLevel * 0.01;
            return baseWearRate * weightEffect * timeEffect;
        }

        shouldShedParticle(params) {
            if (params.weightFactor <= 1.2) return false;
            const probability = 0.05 * (params.weightFactor - 1);
            return Math.random() < probability;
        }

        createWearParticle(centerX, centerY, radius) {
            const angle = Math.random() * Math.PI * 2;
            const r = 50 + Math.random() * radius;
            return {
                x: centerX + Math.cos(angle) * r,
                y: centerY + Math.sin(angle) * r,
                size: 2 + Math.random() * 3,
                vx: (Math.random() - 0.5) * 1.5,
                vy: 1 + Math.random(),
                alpha: 0.7
            };
        }

        calculateEfficiencyLoss() {
            return this.wearLevel * 0.005;
        }

        update(deltaTime, params, centerX, centerY, radius) {
            const wearRate = this.calculateWearRate(params);
            this.wearLevel = Math.min(100, this.wearLevel + wearRate * deltaTime / 1000);
            this.totalWear += wearRate * deltaTime / 1000;

            if (this.shouldShedParticle(params)) {
                const particle = this.createWearParticle(centerX, centerY, radius);
                this.wearParticles.push(particle);
                this.particlesShed++;
            }

            this.wearParticles = this.wearParticles.filter(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.alpha -= 0.005;
                return p.alpha > 0;
            });
        }

        reset() {
            this.wearLevel = 0;
            this.totalWear = 0;
            this.particlesShed = 0;
            this.wearParticles = [];
        }

        get state() {
            return {
                wearLevel: this.wearLevel,
                totalWear: this.totalWear,
                particlesShed: this.particlesShed,
                efficiencyLoss: this.calculateEfficiencyLoss()
            };
        }
    }

    class WaterMaterialRatioStore {
        constructor() {
            this.wmrData = new Map();
            this.initDefaultData();
        }

        initDefaultData() {
            const defaultData = [
                { wmr: 2, fineness: 80, yieldRate: 45, viscosity: 80, note: '浓浆' },
                { wmr: 3, fineness: 100, yieldRate: 65, viscosity: 50, note: '标准' },
                { wmr: 4, fineness: 110, yieldRate: 78, viscosity: 35, note: '适中' },
                { wmr: 5, fineness: 115, yieldRate: 88, viscosity: 25, note: '稀浆' },
                { wmr: 6, fineness: 112, yieldRate: 92, viscosity: 18, note: '过稀' },
                { wmr: 8, fineness: 105, yieldRate: 95, viscosity: 12, note: '极稀' }
            ];
            defaultData.forEach(d => this.wmrData.set(d.wmr, d));
        }

        addData(wmr, fineness, yieldRate, viscosity, note = '') {
            this.wmrData.set(wmr, { wmr, fineness, yieldRate, viscosity, note });
        }

        getData(wmr) {
            return this.wmrData.get(wmr) || null;
        }

        getOptimalWMR(targetYield = 85) {
            let optimal = null;
            let minDiff = Infinity;
            this.wmrData.forEach(data => {
                const diff = Math.abs(data.yieldRate - targetYield);
                if (diff < minDiff) {
                    minDiff = diff;
                    optimal = data;
                }
            });
            return optimal;
        }

        getFinenessCurve() {
            return Array.from(this.wmrData.values()).sort((a, b) => a.wmr - b.wmr)
                .map(d => ({ wmr: d.wmr, fineness: d.fineness }));
        }

        getYieldRateCurve() {
            return Array.from(this.wmrData.values()).sort((a, b) => a.wmr - b.wmr)
                .map(d => ({ wmr: d.wmr, yieldRate: d.yieldRate }));
        }

        getAllData() {
            return Array.from(this.wmrData.values()).sort((a, b) => a.wmr - b.wmr);
        }

        toJSON() {
            return this.getAllData();
        }
    }

    class AncientFoodProcessor {
        constructor(config = {}) {
            this.params = new ProcessingParams(config);
            this.state = new ProcessingState();
            this.grinding = new GrindingModule();
            this.mixing = new MixingModule();
            this.wear = new WearModule();
            this.wmrStore = new WaterMaterialRatioStore();
            
            this.centerX = config.centerX || 400;
            this.centerY = config.centerY || 300;
            this.millRadius = config.millRadius || 180;
        }

        update(deltaTime) {
            this.state.time += deltaTime / 1000;
            
            const wearState = this.wear.state;
            
            this.wear.update(deltaTime, this.params, this.centerX, this.centerY, this.millRadius);
            
            this.grinding.update(deltaTime, this.params, wearState, this.state);
            
            this.mixing.update(deltaTime, this.params, this.state);
            
            return this.state;
        }

        setParams(params) {
            Object.assign(this.params, params);
        }

        recordWMRData() {
            const wmr = this.state.waterMaterialRatio;
            this.wmrStore.addData(
                wmr,
                this.state.fineness,
                this.state.yieldRate,
                this.state.viscosity,
                `时间: ${this.state.time.toFixed(1)}s`
            );
        }

        getSnapshot() {
            return {
                ...this.state.toJSON(),
                mill_weight: this.params.millWeight,
                water_speed: this.params.waterSpeed,
                material_feed_rate: this.params.materialFeedRate,
                stone_wear: this.wear.wearLevel,
                total_wear: this.wear.totalWear,
                particles_shed: this.wear.particlesShed,
                grinding_energy: this.grinding.grindingEnergy,
                specific_energy: this.grinding.specificEnergy,
                mix_index: this.mixing.mixIndex,
                homogeneity: this.mixing.homogeneity,
                wmr_curve: this.wmrStore.toJSON()
            };
        }

        reset() {
            this.state.reset();
            this.wear.reset();
            this.grinding.grindingEnergy = 0;
            this.grinding.specificEnergy = 0;
            this.mixing.mixIndex = 0;
            this.mixing.homogeneity = 0;
        }
    }

    return {
        ProcessingParams,
        ProcessingState,
        GrindingModule,
        MixingModule,
        WearModule,
        WaterMaterialRatioStore,
        AncientFoodProcessor,
        createProcessor: (config) => new AncientFoodProcessor(config)
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AncientFoodProcessing;
}
