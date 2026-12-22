function required<T>(value:T|null|undefined, label='template element'):T{
  if(value==null)throw new Error('Missing '+label);
  return value;
}

function attr(el:HTMLElement,key:string):string{
  return required(el.dataset[key],'data-'+key);
}
