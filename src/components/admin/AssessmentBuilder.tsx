"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

type Category={id:string;slug:string;title:string};
type Dimension={key:string;title:string;description:string};
type Option={label:string;score:number};
type Question={prompt:string;dimensionKey:string;options:Option[];reverseScore:boolean;weight:number};

const freshQuestion=(dimensionKey:string):Question=>({
  prompt:"",
  dimensionKey,
  options:[{label:"گزینه اول",score:0},{label:"گزینه دوم",score:1}],
  reverseScore:false,
  weight:1,
});

export function AssessmentBuilder({categories}:{categories:Category[]}){
  const router=useRouter();
  const [title,setTitle]=useState("");
  const [slug,setSlug]=useState("");
  const [subtitle,setSubtitle]=useState("");
  const [description,setDescription]=useState("");
  const [categoryId,setCategoryId]=useState(categories[0]?.id||"");
  const [estimatedMins,setEstimatedMins]=useState(10);
  const [scientificNote,setScientificNote]=useState("");
  const [dimensions,setDimensions]=useState<Dimension[]>([{key:"dimension-1",title:"بُعد اول",description:""}]);
  const [questions,setQuestions]=useState<Question[]>([freshQuestion("dimension-1")]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [issues,setIssues]=useState<{path:string;message:string}[]>([]);
  const [notice,setNotice]=useState("");

  function addDimension(){
    const next=dimensions.length+1;
    setDimensions((items)=>[...items,{key:"dimension-"+next,title:"بُعد "+next,description:""}]);
  }
  function updateDimension(index:number,field:keyof Dimension,value:string){
    setDimensions((items)=>items.map((item,i)=>i===index?{...item,[field]:value}:item));
    if(field==="key"){
      const oldKey=dimensions[index]?.key;
      setQuestions((items)=>items.map((question)=>question.dimensionKey===oldKey?{...question,dimensionKey:value}:question));
    }
  }
  function removeDimension(index:number){
    if(dimensions.length<=1)return;
    const removed=dimensions[index];
    const next=dimensions.filter((_,i)=>i!==index);
    setDimensions(next);
    setQuestions((items)=>items.map((question)=>question.dimensionKey===removed.key?{...question,dimensionKey:next[0].key}:question));
  }
  function addQuestion(){
    setQuestions((items)=>[...items,freshQuestion(dimensions[0]?.key||"dimension-1")]);
  }
  function updateQuestion(index:number,field:keyof Question,value:string|number|boolean){
    setQuestions((items)=>items.map((question,i)=>i===index?{...question,[field]:value}:question));
  }
  function updateOption(questionIndex:number,optionIndex:number,field:keyof Option,value:string|number){
    setQuestions((items)=>items.map((question,i)=>i!==questionIndex?question:{...question,options:question.options.map((option,j)=>j===optionIndex?{...option,[field]:value}:option)}));
  }
  function addOption(questionIndex:number){
    setQuestions((items)=>items.map((question,i)=>i!==questionIndex?question:{...question,options:[...question.options,{label:"گزینه جدید",score:question.options.length}]}));
  }
  function removeOption(questionIndex:number,optionIndex:number){
    setQuestions((items)=>items.map((question,i)=>i!==questionIndex?question:{...question,options:question.options.filter((_,j)=>j!==optionIndex)}));
  }
  function removeQuestion(index:number){
    if(questions.length<=1)return;
    setQuestions((items)=>items.filter((_,i)=>i!==index));
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    setBusy(true);setError("");setIssues([]);setNotice("");
    try{
      const payload={
        slug,title,subtitle,description,categoryId,estimatedMins,scientificNote,
        dimensions,
        questions:questions.map((question,index)=>({...question,sortOrder:index,options:question.options.map((option,optionIndex)=>({...option,sortOrder:optionIndex}))})),
      };
      const response=await fetch("/api/admin/assessments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const body=await response.json();
      if(!response.ok){
        setIssues(body?.error?.issues||[]);
        throw new Error(body?.error?.message||"ثبت آزمون انجام نشد.");
      }
      setNotice("آزمون به‌صورت پیش‌نویس ایجاد شد. تا زمان تأیید علمی و حقوق استفاده منتشر نخواهد شد.");
      router.push("/admin/assessments");
      router.refresh();
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  const fieldClass="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none transition focus:border-[#789486]";
  return <form onSubmit={submit} className="space-y-6">
    <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <h2 className="font-extrabold">اطلاعات پایه</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="text-xs font-bold text-[#607168]">عنوان آزمون<input value={title} onChange={(e)=>setTitle(e.target.value)} required minLength={3} maxLength={180} className={fieldClass}/></label>
        <label className="text-xs font-bold text-[#607168]">شناسه انگلیسی<input value={slug} onChange={(e)=>setSlug(e.target.value.toLowerCase().replace(/\s+/g,"-"))} required dir="ltr" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={fieldClass} placeholder="sample-assessment"/></label>
        <label className="text-xs font-bold text-[#607168]">زیرعنوان<input value={subtitle} onChange={(e)=>setSubtitle(e.target.value)} maxLength={240} className={fieldClass}/></label>
        <label className="text-xs font-bold text-[#607168]">دسته<select value={categoryId} onChange={(e)=>setCategoryId(e.target.value)} required className={fieldClass}>{categories.map((category)=><option key={category.id} value={category.id}>{category.title}</option>)}</select></label>
        <label className="text-xs font-bold text-[#607168]">زمان تقریبی (دقیقه)<input type="number" min={1} max={240} value={estimatedMins} onChange={(e)=>setEstimatedMins(Number(e.target.value))} required className={fieldClass}/></label>
      </div>
      <label className="mt-4 block text-xs font-bold text-[#607168]">توضیحات<input value={description} onChange={(e)=>setDescription(e.target.value)} required minLength={10} maxLength={5000} className={fieldClass}/></label>
      <label className="mt-4 block text-xs font-bold text-[#607168]">یادداشت علمی و محدودیت‌ها<textarea value={scientificNote} onChange={(e)=>setScientificNote(e.target.value)} rows={3} maxLength={5000} className={fieldClass}/></label>
    </section>

    <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <div className="flex items-center justify-between gap-4"><div><h2 className="font-extrabold">ابعاد ارزیابی</h2><p className="mt-1 text-xs text-[#8a958e]">هر سؤال باید دقیقاً به یکی از این ابعاد متصل شود.</p></div><button type="button" onClick={addDimension} className="inline-flex items-center gap-2 rounded-full bg-[#eff3ef] px-4 py-2.5 text-xs font-bold text-[#587463]"><Plus size={14}/> افزودن بُعد</button></div>
      <div className="mt-5 space-y-3">{dimensions.map((dimension,index)=><div key={index} className="grid gap-3 rounded-2xl bg-[#f7f8f4] p-4 md:grid-cols-[1fr_1.2fr_auto]">
        <input aria-label="کلید بُعد" value={dimension.key} onChange={(e)=>updateDimension(index,"key",e.target.value)} required dir="ltr" placeholder="dimension-key" className="rounded-xl border border-[#e5e7df] bg-white px-3 py-3 text-xs outline-none focus:border-[#789486]"/>
        <input aria-label="عنوان بُعد" value={dimension.title} onChange={(e)=>updateDimension(index,"title",e.target.value)} required placeholder="عنوان بُعد" className="rounded-xl border border-[#e5e7df] bg-white px-3 py-3 text-sm outline-none focus:border-[#789486]"/>
        <button type="button" onClick={()=>removeDimension(index)} disabled={dimensions.length<=1} className="rounded-xl px-3 text-[#a36e69] disabled:opacity-30"><Trash2 size={17}/></button>
        <input aria-label="توضیح بُعد" value={dimension.description} onChange={(e)=>updateDimension(index,"description",e.target.value)} placeholder="توضیح مختصر" className="rounded-xl border border-[#e5e7df] bg-white px-3 py-3 text-xs outline-none md:col-span-3"/>
      </div>)}</div>
    </section>

    <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <div className="flex items-center justify-between gap-4"><div><h2 className="font-extrabold">سؤال‌ها و گزینه‌ها</h2><p className="mt-1 text-xs text-[#8a958e]">این فرم فقط نسخه پیش‌نویس می‌سازد؛ محتوای آزمون باید از نظر علمی و حقوقی بررسی شود.</p></div><button type="button" onClick={addQuestion} className="inline-flex items-center gap-2 rounded-full bg-[#eff3ef] px-4 py-2.5 text-xs font-bold text-[#587463]"><Plus size={14}/> سؤال جدید</button></div>
      <div className="mt-5 space-y-5">{questions.map((question,index)=><article key={index} className="rounded-2xl border border-[#ecece5] p-5">
        <div className="flex items-center justify-between"><span className="text-xs font-bold text-[#789486]">سؤال {index+1}</span><button type="button" onClick={()=>removeQuestion(index)} disabled={questions.length<=1} className="text-[#a36e69] disabled:opacity-30"><Trash2 size={16}/></button></div>
        <textarea value={question.prompt} onChange={(e)=>updateQuestion(index,"prompt",e.target.value)} required minLength={3} rows={2} placeholder="متن سؤال را وارد کن" className={fieldClass}/>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <label className="text-xs font-bold text-[#607168]">بُعد<select value={question.dimensionKey} onChange={(e)=>updateQuestion(index,"dimensionKey",e.target.value)} className={fieldClass}>{dimensions.map((dimension)=><option key={dimension.key} value={dimension.key}>{dimension.title}</option>)}</select></label>
          <label className="text-xs font-bold text-[#607168]">وزن<input type="number" min={0.01} max={100} step={0.01} value={question.weight} onChange={(e)=>updateQuestion(index,"weight",Number(e.target.value))} className={fieldClass}/></label>
          <label className="mt-7 flex items-center gap-2 text-xs font-bold text-[#607168]"><input type="checkbox" checked={question.reverseScore} onChange={(e)=>updateQuestion(index,"reverseScore",e.target.checked)} className="h-4 w-4 accent-[#789486]"/> نمره‌گذاری معکوس</label>
        </div>
        <div className="mt-5 space-y-2">{question.options.map((option,optionIndex)=><div key={optionIndex} className="grid grid-cols-[1fr_100px_34px] gap-2">
          <input value={option.label} onChange={(e)=>updateOption(index,optionIndex,"label",e.target.value)} required placeholder="متن گزینه" className="rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm outline-none focus:border-[#789486]"/>
          <input type="number" step="any" value={option.score} onChange={(e)=>updateOption(index,optionIndex,"score",Number(e.target.value))} aria-label="امتیاز گزینه" className="rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm text-center outline-none focus:border-[#789486]"/>
          <button type="button" onClick={()=>removeOption(index,optionIndex)} disabled={question.options.length<=2} className="text-[#a36e69] disabled:opacity-30"><Trash2 size={16}/></button>
        </div>)}</div>
        <button type="button" onClick={()=>addOption(index)} className="mt-3 text-xs font-bold text-[#668675]">+ افزودن گزینه</button>
      </article>)}</div>
    </section>

    {error&&<div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm leading-7 text-red-700">{error}{issues.length>0&&<ul className="mt-2 list-disc pr-5">{issues.slice(0,8).map((issue,i)=><li key={i}>{issue.path}: {issue.message}</li>)}</ul>}</div>}
    {notice&&<p role="status" className="rounded-xl bg-[#eff3ef] p-4 text-sm text-[#54745f]">{notice}</p>}
    <div className="flex flex-wrap items-center justify-between gap-4"><p className="max-w-2xl text-xs leading-7 text-[#8b9690]">ذخیره این فرم آزمون را منتشر نمی‌کند. پیش از انتشار باید منبع، حقوق استفاده، اعتبار علمی و نسخه فارسی در گردش بازبینی بررسی شوند.</p><button disabled={busy||categories.length===0} className="inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-7 py-4 text-sm font-bold text-white disabled:opacity-40">{busy?"در حال ذخیره...":"ذخیره به‌صورت پیش‌نویس"} <ArrowLeft size={17}/></button></div>
  </form>;
}
