import { useMemo, useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { PowerReading } from '@/services/energy';
import { useEnergy } from '@/hooks/useEnergy';
import { styles } from '@/theme';

const BLUE = '#398CE8';
const ORANGE = '#F59E0B';
const MUTED = '#91A7BF';

type PlotPoint = { time:string; value:number; reading:PowerReading; x:number; y:number };

export default function PowerScreen() {
  const { powerHistory } = useEnergy();
  const dates = Object.keys(powerHistory ?? {}).sort((a,b) => parseDate(a)-parseDate(b));
  const [selected, setSelected] = useState('');
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const date = selected || dates[dates.length - 1] || '';
  const readings = useMemo(() => Object.entries(powerHistory?.[date] ?? {})
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([time, reading]) => ({ time, reading, value: Number(reading?.potencia ?? 0) }))
    .filter(point => Number.isFinite(point.value)), [powerHistory,date]);

  const activeIndex = selectedPointIndex !== null && selectedPointIndex < readings.length
    ? selectedPointIndex : readings.length - 1;
  const activeReading = readings[activeIndex];
  const maxAbs = Math.max(0.1, ...readings.map(p => Math.abs(p.value)));
  const chart = useMemo(() => makePlot(readings, maxAbs), [readings, maxAbs]);

  return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>ANÁLISE EM TEMPO</Text>
    <Text style={styles.heading}>Histórico de potência</Text>
    <Text style={styles.muted}>Azul: consumo da rede • Laranja: injeção na rede.</Text>

    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{maxHeight:48, marginTop:14}}>
      <View style={styles.dateRow}>{dates.map(d => <Pressable key={d} onPress={() => { setSelected(d); setSelectedPointIndex(null); }}
        style={[styles.dateChip, date === d && styles.periodActive]}>
        <Text style={[styles.periodText, date === d && styles.periodTextActive]}>{d}</Text>
      </Pressable>)}</View>
    </ScrollView>

    <View style={styles.chartCard}>
      <Text style={styles.cardLabel}>POTÊNCIA (kW)</Text>
      <View style={{marginTop:12}}>
        {readings.length > 0 ? <Svg width="100%" height={245} viewBox="0 0 340 245">
          {chart.ticks.map((tick, i) => <G key={i}>
            <Line x1="43" x2="332" y1={tick.y} y2={tick.y} stroke={tick.value === 0 ? '#D6E2EF' : '#29425E'}
              strokeWidth={tick.value === 0 ? 1.5 : 1} strokeDasharray={tick.value === 0 ? undefined : '3 4'} />
            <SvgText x="37" y={tick.y+3} fill={MUTED} fontSize="9" textAnchor="end">{tick.value.toFixed(2)}</SvgText>
          </G>)}
          {chart.labels.map((label,i) => <SvgText key={i} x={label.x} y="237" fill={MUTED} fontSize="9" textAnchor="middle">{label.text}</SvgText>)}
          {chart.bluePaths.map((d,i) => <Path key={`b${i}`} d={d} fill="none" stroke={BLUE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />)}
          {chart.orangePaths.map((d,i) => <Path key={`o${i}`} d={d} fill="none" stroke={ORANGE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />)}
          {chart.points.map((p,i) => <G key={i}>
            <Circle cx={p.x} cy={p.y} r="11" fill="transparent" onPress={() => setSelectedPointIndex(i)} />
            <Circle cx={p.x} cy={p.y} r={i === activeIndex ? 5 : 2.5}
              fill={p.value < 0 ? ORANGE : BLUE}
              stroke={i === activeIndex ? '#F2F7FC' : 'none'} strokeWidth={i === activeIndex ? 1.5 : 0}
              pointerEvents="none" />
          </G>)}
        </Svg> : <Text style={styles.empty}>Sem pontos de potência para esta data.</Text>}
      </View>
      <Text style={styles.chartUnit}>Toque em um ponto para consultar os valores • linha zero = equilíbrio</Text>
    </View>

    {activeReading && <View style={styles.infoCard}>
      <Text style={styles.cardLabel}>LEITURA SELECIONADA • {activeReading.time}</Text>
      <Text style={[styles.infoValue,{color:activeReading.value < 0 ? ORANGE : BLUE}]}>
        {activeReading.value > 0 ? '+' : ''}{activeReading.value.toFixed(3).replace('.', ',')} kW
      </Text>
      <Text style={styles.muted}>{activeReading.value < 0 ? 'Injetando energia na rede' : activeReading.value > 0 ? 'Consumindo energia da rede' : 'Potência em equilíbrio'}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:18,marginTop:16}}>
        <Reading label="Tensão" value={fmt(activeReading.reading.tensao,1)} unit="V"/>
        <Reading label="Corrente" value={fmt(activeReading.reading.corrente,3)} unit="A"/>
        <Reading label="Fator de potência" value={fmt(activeReading.reading.fator_potencia,3)} unit=""/>
      </View>
    </View>}
    <Text style={styles.footnote}>O sinal da potência é mantido. Valores negativos são desenhados em laranja e positivos em azul.</Text>
  </ScrollView>;
}

function Reading({label,value,unit}:{label:string;value:string;unit:string}) {
 return <View style={{minWidth:82}}>
  <Text style={styles.cardLabel}>{label.toUpperCase()}</Text>
  <Text style={{fontSize:17,fontWeight:'700',color:'#F2F7FC',marginTop:5}}>{value} <Text style={{fontSize:11,color:MUTED}}>{unit}</Text></Text>
 </View>;
}
function fmt(value?:number,digits=2) {
 return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits).replace('.',',') : '--';
}
function parseDate(value:string) {
 const [d,m,y] = value.split('-').map(Number);
 return new Date(y,m-1,d).getTime();
}

// Divide a curva no cruzamento de zero para que cada trecho tenha a cor correta.
function makePlot(readings:{time:string;value:number;reading:PowerReading}[], maxAbs:number) {
 if (readings.length === 0) {
   return { points: [] as PlotPoint[], bluePaths: [] as string[], orangePaths: [] as string[],
     ticks: [] as {value:number;y:number}[], labels: [] as {x:number;text:string}[] };
 }
 const left=44, right=330, top=18, bottom=215;
 const xAt=(i:number)=>readings.length<=1 ? (left+right)/2 : left+(i/(readings.length-1))*(right-left);
 const yAt=(v:number)=>top+((maxAbs-v)/(2*maxAbs))*(bottom-top);
 const points:PlotPoint[]=readings.map((p,i)=>({...p,x:xAt(i),y:yAt(p.value)}));
 const bluePaths:string[]=[];
 const orangePaths:string[]=[];
 let activeSign:number|undefined;
 let path='';
 const finish=()=>{ if(path){(activeSign===-1?orangePaths:bluePaths).push(path);path='';} };
 const begin=(sign:number,x:number,y:number)=>{activeSign=sign;path=`M ${x} ${y}`;};
 for(let i=0;i<points.length;i++){
   const p=points[i];
   const sign=p.value<0?-1:1;
   if(i===0){begin(sign,p.x,p.y);continue;}
   const prev=points[i-1];
   const prevSign=prev.value<0?-1:1;
   if(sign===prevSign){
     if(!path) begin(sign,prev.x,prev.y);
     path+=` L ${p.x} ${p.y}`;
   } else {
     const ratio=prev.value/(prev.value-p.value);
     const crossX=prev.x+(p.x-prev.x)*ratio;
     const zeroY=yAt(0);
     if(!path) begin(prevSign,prev.x,prev.y);
     path+=` L ${crossX} ${zeroY}`;
     finish();
     begin(sign,crossX,zeroY);
     path+=` L ${p.x} ${p.y}`;
   }
 }
 finish();
 const ticks=[-maxAbs,-maxAbs/2,0,maxAbs/2,maxAbs].map(value=>({value,y:yAt(value)}));
 const labelIndexes=[0,Math.floor((readings.length-1)/2),readings.length-1].filter((v,i,a)=>a.indexOf(v)===i);
 const labels=labelIndexes.map(index=>({x:xAt(index),text:readings[index].time}));
 return {points,bluePaths,orangePaths,ticks,labels};
}