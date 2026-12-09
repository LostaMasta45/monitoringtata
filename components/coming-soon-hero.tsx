/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./coming-soon-hero.module.css";

const SINK = 240;
const RISE = 820;
const DEPTH = 0.27;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const VERTEX_SHADER = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 R;uniform float T,S,K;out vec4 O;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);p=mat2(.8,.6,-.6,.8)*p+5.3;for(int i=0;i<5;i++){s+=a*n(p);p=m*p;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;
  float asp=R.x/R.y;vec2 p=vec2(uv.x*asp,uv.y);
  float t=T*.05;
  vec2 w=vec2(fbm(p*1.3+vec2(t,-t*.6)),fbm(p*1.3+vec2(-t*.8,t)+7.));
  float d=fbm(p*1.9+w*1.7+vec2(t*1.6,-t*1.1+S*.5));
  float e=fbm(p*.9-w+vec2(-t,t*.5)+3.);
  float low=smoothstep(.70,1.04,uv.y+(d-.5)*.34);
  float side=smoothstep(.2,.0,uv.x+(e-.5)*.28)+smoothstep(.8,1.,uv.x+(e-.5)*.28);
  side*=smoothstep(.25,.6,uv.y)*.2;
  float wisps=smoothstep(.5,.78,d)*smoothstep(.22,.5,uv.y)*smoothstep(.86,.6,uv.y)*.18;
  float rest=clamp(low+side+wisps,0.,1.);
  float front=1.02-S*.68;
  float rise=smoothstep(front-.02,front+.26,uv.y+(d-.5)*.5);
  float haze=S*(.3+.46*d);
  float a=clamp(max(rest,max(rise*.97,haze)),0.,1.);
  vec3 dayA=vec3(.97,.93,.84),dayB=vec3(.79,.78,.71);
  vec3 nitA=vec3(.40,.45,.57),nitB=vec3(.15,.19,.29);
  vec3 c=mix(mix(dayB,dayA,d*1.15),mix(nitB,nitA,d*1.1),K);
  float porch=exp(-dot((uv-vec2(.72,.74))*vec2(1.7,2.6),(uv-vec2(.72,.74))*vec2(1.7,2.6))*3.2);
  c=mix(c,vec3(.86,.55,.27),K*porch*.42*(1.-S));
  O=vec4(c*a,a);
}`;

interface ComingSoonHeroProps {
  fontClassName?: string;
}

export function ComingSoonHero({ fontClassName }: ComingSoonHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const setMRef = useRef<HTMLDivElement>(null);
  const setNRef = useRef<HTMLDivElement>(null);
  const pickRef = useRef<(n: 0 | 1) => void>(() => {});
  const [pressedMode, setPressedMode] = useState<0 | 1>(1);

  useEffect(() => {
    const heroEl = heroRef.current;
    const cv = canvasRef.current;
    if (!heroEl || !cv) return;

    const root = heroEl.style;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target: 0 | 1 = 1;
    let from = 1;
    let start = -1e9;
    let queued: 0 | 1 | null = null;
    let swapped = true;
    let k = 1;
    let animating = false;
    let clock = 0;

    const gl = cv.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });

    const U: Record<"R" | "T" | "S" | "K", WebGLUniformLocation | null> = {
      R: null,
      T: null,
      S: null,
      K: null,
    };

    let program: WebGLProgram | null = null;
    let vertShader: WebGLShader | null = null;
    let fragShader: WebGLShader | null = null;

    if (gl) {
      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          console.error(gl.getShaderInfoLog(shader));
        }
        return shader;
      };

      vertShader = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
      fragShader = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      program = gl.createProgram();

      if (program && vertShader && fragShader) {
        gl.attachShader(program, vertShader);
        gl.attachShader(program, fragShader);
        gl.linkProgram(program);
        gl.useProgram(program);
        for (const name of ["R", "T", "S", "K"] as const) {
          U[name] = gl.getUniformLocation(program, name);
        }
      }
    }

    const size = () => {
      if (!gl) return;
      const iw = Math.max(1, window.innerWidth);
      const ih = Math.max(1, window.innerHeight);
      const w = Math.round(Math.min(iw, 960));
      const h = Math.round((w * ih) / iw);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    window.addEventListener("resize", size);
    size();

    const show = (n: 0 | 1) => {
      setMRef.current?.classList.toggle(styles.isOn, !n);
      setNRef.current?.classList.toggle(styles.isOn, !!n);
    };

    const begin = (n: 0 | 1, now: number) => {
      target = n;
      from = k;
      start = now;
      swapped = false;
      animating = true;
    };

    pickRef.current = (n: 0 | 1) => {
      if (n === target && queued === null) return;
      setPressedMode(n);
      if (calm) {
        target = n;
        k = n;
        show(n);
        return;
      }
      if (animating) {
        queued = n;
      } else {
        begin(n, clock);
      }
    };

    const frame = (now: number) => {
      clock = now;
      const d = now - start;
      let y = 0;
      let s = 0;
      let dip = 0;
      let k2 = k;

      if (animating) {
        if (d < SINK) {
          const x = d / SINK;
          y = x * x * (3 - 2 * x) * DEPTH;
        } else {
          if (!swapped) {
            swapped = true;
            show(target);
          }
          const x = clamp((d - SINK) / RISE);
          y = Math.pow(1 - x, 3.4) * DEPTH;
        }

        s =
          smooth(0, SINK * 0.92, d) *
          (1 - smooth(SINK + 70, SINK + RISE * 0.92, d));
        dip = smooth(30, 190, d) * (1 - smooth(330, 720, d));
        k = from + (target - from) * smooth(120, 520, d);
        k2 = from + (target - from) * smooth(340, 760, d);

        if (d >= SINK + RISE) {
          animating = false;
          k = k2 = target;
          y = s = dip = 0;
          if (queued !== null && queued !== target) {
            const q = queued;
            queued = null;
            begin(q, now);
          } else {
            queued = null;
          }
        }
      }

      root.setProperty("--sink", `${(y * window.innerHeight).toFixed(1)}px`);
      root.setProperty("--k", k.toFixed(3));
      root.setProperty("--k2", k2.toFixed(3));
      root.setProperty("--dip", dip.toFixed(3));

      if (gl && program) {
        gl.uniform2f(U.R, cv.width, cv.height);
        gl.uniform1f(U.T, now / 1000);
        gl.uniform1f(U.S, s);
        gl.uniform1f(U.K, k);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };

    let rafId = 0;
    const loop = (t: number) => {
      frame(t);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", size);
      pickRef.current = () => {};
      if (gl) {
        if (program) gl.deleteProgram(program);
        if (vertShader) gl.deleteShader(vertShader);
        if (fragShader) gl.deleteShader(fragShader);
      }
    };
  }, []);

  return (
    <main
      ref={heroRef}
      className={`${styles.hero}${fontClassName ? ` ${fontClassName}` : ""}`}
    >
      <div className={`${styles.layer} ${styles.sky}`}>
        <img
          id="skyM"
          alt=""
          src="/hero/sky-morning.webp"
          loading="eager"
          fetchPriority="high"
        />
        <img
          id="skyN"
          className={styles.skyN}
          alt=""
          src="/hero/sky-night.webp"
          loading="eager"
          fetchPriority="high"
        />
      </div>

      <div className={`${styles.layer} ${styles.home}`}>
        <div ref={setMRef} className={styles.set} id="setM">
          <div className={`${styles.layer} ${styles.ground}`}>
            <img alt="" src="/hero/ground-morning.webp" loading="eager" />
          </div>
          <img
            className={styles.cut}
            alt="Rumah modern dengan panel surya dalam cahaya pagi yang lembut"
            src="/hero/cutout-morning.webp"
            loading="eager"
          />
        </div>

        <div ref={setNRef} className={`${styles.set} ${styles.isOn}`} id="setN">
          <div className={`${styles.layer} ${styles.ground}`}>
            <img
              alt=""
              src="/hero/ground-night.webp"
              loading="eager"
              fetchPriority="high"
            />
          </div>
          <img
            className={styles.cut}
            alt="Rumah modern yang sama di malam hari dengan cahaya jendela hangat"
            src="/hero/cutout-night.webp"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </div>

      <div className={styles.tilt} />
      <canvas ref={canvasRef} id="fog" className={styles.fog} aria-hidden="true" />

      <div className={styles.ui}>
        <header className={styles.bar}>
          <Link className={styles.logo} href="/" aria-label="AJM Monitoring">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <g fill="color-mix(in srgb,#6d8f2a calc((1 - var(--k))*100%),#d8ee8e)">
                <circle cx="20" cy="20" r="0" />
                <path id="ajm-ray" d="M18.3 3.5h3.4l.9 8.4h-5.2Z" />
                <use href="#ajm-ray" transform="rotate(30 20 20)" />
                <use href="#ajm-ray" transform="rotate(60 20 20)" />
                <use href="#ajm-ray" transform="rotate(90 20 20)" />
                <use href="#ajm-ray" transform="rotate(120 20 20)" />
                <use href="#ajm-ray" transform="rotate(150 20 20)" />
                <use href="#ajm-ray" transform="rotate(180 20 20)" />
                <use href="#ajm-ray" transform="rotate(210 20 20)" />
                <use href="#ajm-ray" transform="rotate(240 20 20)" />
                <use href="#ajm-ray" transform="rotate(270 20 20)" />
                <use href="#ajm-ray" transform="rotate(300 20 20)" />
                <use href="#ajm-ray" transform="rotate(330 20 20)" />
              </g>
            </svg>
            AJM Monitoring
          </Link>

          <ul className={styles.links}>
            <li>
              <a href="#tentang">Tentang Kami</a>
            </li>
            <li>
              <a href="#layanan">Layanan</a>
            </li>
            <li>
              <Link href="/progress">Proyek</Link>
            </li>
            <li>
              <a href="#karier">Karier</a>
            </li>
            <li>
              <a href="#kontak">Kontak</a>
            </li>
          </ul>

          <div className={styles.side}>
            <Link href={process.env.NODE_ENV === "production" ? "https://app.tatabersama.web.id/login" : "/login"}>Login Admin</Link>
            <Link className={styles.cta} href="/progress">
              Portal Progres
            </Link>
          </div>
        </header>

        <h1 className={styles.headline}>
          <span className={styles.l1}>COMING SOON</span>
        </h1>

        <div className={styles.dock}>
          <div className={styles.toggle} role="group" aria-label="Waktu hari">
            <button
              id="bm"
              type="button"
              className={styles.bm}
              aria-pressed={pressedMode === 0}
              onClick={() => pickRef.current(0)}
            >
              <b>Pagi</b>
              <small>Segera Hadir</small>
            </button>
            <button
              id="bn"
              type="button"
              className={styles.bn}
              aria-pressed={pressedMode === 1}
              onClick={() => pickRef.current(1)}
            >
              <b>Malam</b>
              <small>Segera Hadir</small>
            </button>
          </div>

          <p className={styles.cap}>
            Kami sedang menyiapkan pengalaman website baru yang lebih cepat dan modern.{" "}
            <br />
            Sementara itu, pantau progres proyek secara langsung melalui Portal Progres.
          </p>
        </div>
      </div>
    </main>
  );
}
