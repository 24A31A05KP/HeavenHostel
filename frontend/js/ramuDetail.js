import * as THREE from "./vendor/three.module.js";

// Add relative shapes to the supplied ghost mesh before its first render.
// Preserve the asset's mouthOpen target, rest pose and the separate ending rig.
export function detailGhost(g) {
    const drives = [], eyes=[];
    // Keep the pupils visible in dark rooms by tinting the emission with
    // the same vertex colours that define the iris and sclera.
    const pearl = material => {
        material.emissive.setRGB(.15,.165,.16);
        material.onBeforeCompile = shader => {
            shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
                "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;");
        };
        eyes.push(material);
    };
    const sat = x => Math.max(0, Math.min(1,x));
    g.traverse(o => {
        if (o.isMesh && (o.name==="EyeL"||o.name==="EyeR")) {
            o.material=o.material.clone();
            pearl(o.material);
            return;
        }
        if (!o.isMesh || !["Head","Eyelashes","Hair","Shirt","Trousers","Rags","UniformTrim","Undershirt","Body","Shoes"].includes(o.name)) return;
        const geo=o.geometry, p=geo.attributes.position;
        const colors = new Float32Array(3*p.count);
        const head=o.name==="Head", hair=o.name==="Hair", skin=head||o.name==="Body";
        const lashes=o.name==="Eyelashes";
        const cloth=["Rags","UniformTrim","Shirt"].includes(o.name);
        const shape = name => {
            const attr=new THREE.BufferAttribute(new Float32Array(3*p.count),3);
            attr.name=name;
            const list=geo.morphAttributes.position ||= [];
            geo.morphTargetsRelative=true;
            const idx=list.push(attr)-1;
            // Three packs morph normals alongside positions if the source provides them.
            for (const key of ["normal","color"]) {
                const a=geo.morphAttributes[key];
                if (a) a.push(new THREE.BufferAttribute(new Float32Array(3*p.count),3));
            }
            drives.push({o,idx,name});
            return attr;
        };
        const smile=head && shape("smile"), brow=head && shape("anger"), glare=head && shape("glare");
        const blinkR=(head||lashes) && shape("blinkR");
        const blinkL=(head||lashes) && shape("blinkL");
        const snarl=head && shape("snarl");
        const sweep=cloth && shape("sweep");
        const movement=(hair||cloth) && shape(hair ? "locks":"hem");
        for(let i=0;i<p.count;i++) {
            const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(x);
            const grain=Math.sin(135*x+48*z)*Math.cos(86*y-39*x);
            const wave=Math.sin(31*y+11*z+5*Math.sin(13*x));
            const dirt=sat((1.2-y)*0.68+0.12*wave);
            if (skin) {
                const socket=head && z>0.06 ? Math.exp(-(((ax-0.031)/0.026)**2+((y-1.758)/0.019)**2)) : 0;
                const k=1.08+.075*grain+.04*wave-.34*socket;
                colors.set([k*0.94,k,k*1.035],3*i);
            } else if (hair) {
                const k=0.9+0.13*Math.sin(235*x+120*z+2*wave)+0.07*grain;
                colors.set([k*0.94,k,k*1.1],3*i);
                const tip=sat((1.855-y)*3.7);
                movement.setXYZ(i,0.016*tip,0.003*tip,-0.006*tip);
            } else {
                const k=0.99+0.055*grain+0.04*wave-dirt*0.25;
                colors.set([k,k*(1-dirt*0.08),k*(1-dirt*0.16)],3*i);
                if (cloth||o.name==="Undershirt") {
                    // A few dried flecks on the left cuff and the lower right panel.
                    const mark=Math.exp(-(((x-.211)/.036)**2+((y-1.25)/.044)**2))
                        +Math.exp(-(((x+.094)/.042)**2+((y-.96)/.05)**2))*sat(13*z);
                    const stain=sat(mark*(.75+.3*grain+.18*wave));
                    colors[3*i]*=1+stain*.34;
                    colors[3*i+1]*=1-stain*.76;
                    colors[3*i+2]*=1-stain*.68;
                }
                if (movement) {
                    const edge=o.name==="Rags" ? sat(1.24-y) : sat((1.17-y)*5);
                    // Let the two open panels swing outside the thighs.
                    movement.setXYZ(i,Math.sign(x)*edge*.016,.011*edge,Math.sign(z)*edge*.019);
                    sweep.setXYZ(i,.022*edge,.007*edge*Math.sign(x),-.009*edge*Math.sign(x));
                }
            }
            if ((head||lashes) && z>0.072 && ax>0.009 && ax<0.058) {
                const seam=1.7546+0.038*(ax-0.031);
                const k=lashes?1:sat((0.022-Math.abs(y-1.757))/0.012)*sat((0.023-Math.abs(ax-0.031))/0.01);
                // Bring both lid edges together over the eyeball. Lashes follow the same seam.
                const surface=0.0962-32*(ax-0.031)**2-0.16*(ax-0.031);
                (x>0?blinkL:blinkR).setXYZ(i,0,(seam-y)*k,Math.max(0,surface-z)*k);
            }
            if (head && z>0.065) {
                const corner=Math.exp(-(((ax-0.032)/0.017)**2+((y-1.692)/0.02)**2));
                smile.setXYZ(i,Math.sign(x)*0.006*corner,0.012*corner*(x>0?1:0.65),-0.002*corner);
                const arch=Math.exp(-(((ax-0.026)/0.028)**2+((y-1.78)/0.012)**2));
                brow.setXYZ(i,0,arch*(ax-.038)*.42,arch*.004);
                const lid=Math.exp(-(((ax-.032)/.018)**2+((y-1.747)/.006)**2));
                glare.setXYZ(i,0,.0023*lid-.002*arch,.0012*lid);
                const lip = Math.exp(-(((ax-.014)/.016)**2+((y-1.698)/.007)**2));
                const sneer = lip*(x<0 ? .0046 : .0019);
                snarl.setXYZ(i,Math.sign(x)*.003*corner,sneer-.0016*corner,.0016*lip);
            }
        }
        if (movement||head||lashes) {
            const original = o.morphTargetDictionary;
            o.updateMorphTargets();
            Object.assign(o.morphTargetDictionary,original);
        }
        const authored=geo.attributes.color;
        if (authored) for (let i=0;i<p.count;i++) {
            colors[3*i]*=authored.getX(i);
            colors[3*i+1]*=authored.getY(i);
            colors[3*i+2]*=authored.getZ(i);
        }
        geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
        o.material=o.material.clone();
        o.material.vertexColors=true;
        o.material.roughness=hair?0.52:skin?0.78:0.94;
    });
    return motion => {
        for (const eye of eyes) eye.emissiveIntensity=.19+.23*motion.alert+.43*motion.anger+.12*(motion.glare||0);
        for (const d of drives) d.o.morphTargetInfluences[d.idx]=motion[d.name] || 0;
    };
}
