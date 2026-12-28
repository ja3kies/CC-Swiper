use std::{collections::HashMap,io::Read};
use flate2::read::{DeflateDecoder,ZlibDecoder};
// 0x00B2D882 is a Sims 4 DST image resource, not a generic RGB swatch.
pub const TYPE_DST_IMAGE:u32=0x00B2D882;
const MAGIC:&[u8;4]=b"DBPF";
const DEFLATE:u16=0x5A42;
const MAX_DBPF_ENTRIES:usize=1_000_000;
const MAX_RESOURCE_BYTES:u32=256*1024*1024;
#[derive(Debug,Clone)] pub struct DbfEntry{pub rtype:u32,pub group:u32,pub hi:u32,pub lo:u32,pub offset:u32,pub compressed_size:u32,pub uncompressed_size:u32,pub compression:u16,pub committed:u16,pub extended:bool}
#[derive(Debug,Clone)] pub struct DbfIndex{pub flags:u32,pub constants:HashMap<&'static str,u32>,pub entries:Vec<DbfEntry>}
#[derive(Debug,Clone,serde::Serialize)] pub struct SwatchInfo{pub index:usize,pub resource_id:String,pub rtype:u32,pub group:u32,pub instance:String,pub current_color:Option<String>}
fn u32le(b:&[u8],p:usize)->Result<u32,String>{let x=b.get(p..p.checked_add(4).ok_or("offset overflow")?).ok_or("truncated DBPF field")?;Ok(u32::from_le_bytes(x.try_into().map_err(|_|"invalid u32")?))}
fn u16le(b:&[u8],p:usize)->Result<u16,String>{let x=b.get(p..p.checked_add(2).ok_or("offset overflow")?).ok_or("truncated DBPF field")?;Ok(u16::from_le_bytes(x.try_into().map_err(|_|"invalid u16")?))}
fn range(len:usize,o:u32,n:u32)->Result<std::ops::Range<usize>,String>{let s=o as usize;let e=s.checked_add(n as usize).ok_or("resource range overflow")?;if e>len{return Err("resource outside package bounds".into())}Ok(s..e)}
pub fn hex32(n:u32)->String{format!("{n:08X}")} pub fn instance_hex(h:u32,l:u32)->String{format!("{}{}",hex32(h),hex32(l))} pub fn resource_id(t:u32,g:u32,i:&str)->String{format!("{}-{}-{}",hex32(t),hex32(g),i)}
pub fn parse_dbf_index(d:&[u8])->Result<DbfIndex,String>{
 if d.len()<96||d.get(0..4)!=Some(MAGIC.as_slice()){return Err("Invalid or truncated DBPF header".into())}
 let count=u32le(d,0x24)? as usize;let short=u32le(d,0x28)?;let size=u32le(d,0x2c)?;
 if count==0{return Err("DBPF index is empty".into())}
 if count>MAX_DBPF_ENTRIES{return Err("DBPF index contains too many resources".into())}
 let off=if short==0{usize::try_from(u64::from_le_bytes(d[0x40..0x48].try_into().map_err(|_|"invalid long index offset")?)).map_err(|_|"index offset too large")?}else{short as usize};
 if off<96{return Err("DBPF index overlaps header".into())}let end=off.checked_add(size as usize).ok_or("index range overflow")?;if end>d.len(){return Err("DBPF index outside file".into())}
 let b=&d[off..end];if b.len()<4{return Err("truncated DBPF index".into())}let flags=u32le(b,0)?;if flags&!0x7!=0{return Err(format!("Unsupported DBPF index flags 0x{flags:08X}"))}let mut p=4;let mut constants=HashMap::new();
 for(bit,n)in[(1,"type"),(2,"group"),(4,"hi")]{if flags&bit!=0{constants.insert(n,u32le(b,p)?);p+=4}}
 let mut entries=Vec::with_capacity(count);
 for _ in 0..count{let mut v=[0;3];for(j,n)in["type","group","hi"].iter().enumerate(){v[j]=if let Some(x)=constants.get(n){*x}else{let x=u32le(b,p)?;p+=4;x}}
 let lo=u32le(b,p)?;p+=4;let offset=u32le(b,p)?;p+=4;let packed=u32le(b,p)?;p+=4;let uncompressed_size=u32le(b,p)?;p+=4;let extended=packed&0x80000000!=0;
 let(compression,committed)=if extended{let x=u16le(b,p)?;let y=u16le(b,p+2)?;p+=4;(x,y)}else{(0,0)};
 entries.push(DbfEntry{rtype:v[0],group:v[1],hi:v[2],lo,offset,compressed_size:packed&0x7fffffff,uncompressed_size,compression,committed,extended});}
 if p!=b.len(){return Err(format!("DBPF index size mismatch: parsed {p} bytes, index declares {} bytes",b.len()))}
 Ok(DbfIndex{flags,constants,entries})
}
pub fn raw_resource_bytes(d:&[u8],e:&DbfEntry)->Result<Vec<u8>,String>{Ok(d[range(d.len(),e.offset,e.compressed_size)?].to_vec())}
pub fn extract_resource_bytes(d:&[u8],e:&DbfEntry)->Result<Vec<u8>,String>{
 if e.uncompressed_size>MAX_RESOURCE_BYTES||e.compressed_size>MAX_RESOURCE_BYTES{
  return Err("DBPF resource exceeds the 256 MiB safety limit".into())
 }
 let raw=raw_resource_bytes(d,e)?;
 if !e.extended||e.compression==0{
  if raw.len()!=e.uncompressed_size as usize{
   return Err("Uncompressed DBPF resource size does not match its index entry".into())
  }
  return Ok(raw)
 }
 if e.compression!=DEFLATE{return Err(format!("Unsupported compression 0x{:04X}",e.compression))}
 // Bound output while streaming: checking the size only after read_to_end would
 // still allow a crafted deflate stream to exhaust memory before rejection.
 let limit=u64::from(MAX_RESOURCE_BYTES)+1;
 let mut out=Vec::with_capacity((e.uncompressed_size as usize).min(8*1024*1024));
 let zlib_result=ZlibDecoder::new(raw.as_slice()).take(limit).read_to_end(&mut out);
 let decoded=zlib_result.is_ok() && out.len()==e.uncompressed_size as usize;
 if !decoded{
  out.clear();
  DeflateDecoder::new(raw.as_slice()).take(limit).read_to_end(&mut out)
   .map_err(|_|"Resource decompression failed")?;
 }
 if out.len()>MAX_RESOURCE_BYTES as usize{
  return Err("Decompressed DBPF resource exceeds the 256 MiB safety limit".into())
 }
 if out.len()!=e.uncompressed_size as usize{
  return Err("Decompressed DBPF resource size does not match its index entry".into())
 }
 Ok(out)
}
/// Estimate a representative color only from a successfully decoded raster image.
/// Never interpret arbitrary DBPF bytes as RGB triples.
pub fn detect_color_from_bytes(b:&[u8])->Option<String>{
 let image=image::load_from_memory(b).ok()?.to_rgba8();
 let total=image.width() as usize*image.height() as usize;
 if total==0{return None}
 let stride=(total/4096).max(1);
 let mut sum=[0u64;3];let mut count=0u64;
 for (index,pixel) in image.pixels().enumerate(){
  if index%stride!=0||pixel[3]<16{continue}
  for channel in 0..3{sum[channel]+=u64::from(pixel[channel]);}
  count+=1;
 }
 if count==0{return None}
 Some(format!("#{:02X}{:02X}{:02X}",sum[0]/count,sum[1]/count,sum[2]/count))
}
pub fn extract_color_swatches(d:&[u8])->Result<Vec<SwatchInfo>,String>{let idx=parse_dbf_index(d)?;let mut out=Vec::new();for(i,e)in idx.entries.iter().enumerate(){if e.rtype==TYPE_DST_IMAGE{let b=extract_resource_bytes(d,e)?;let instance=instance_hex(e.hi,e.lo);out.push(SwatchInfo{index:i,resource_id:resource_id(e.rtype,e.group,&instance),rtype:e.rtype,group:e.group,instance,current_color:detect_color_from_bytes(&b)})}}Ok(out)}
pub fn parse_hex_color(s:&str)->Result<(u8,u8,u8),String>{let h=s.strip_prefix('#').unwrap_or(s);if h.len()!=6||!h.bytes().all(|c|c.is_ascii_hexdigit()){return Err("Expected colour in #RRGGBB format".into())}Ok((u8::from_str_radix(&h[0..2],16).map_err(|_|"invalid red")?,u8::from_str_radix(&h[2..4],16).map_err(|_|"invalid green")?,u8::from_str_radix(&h[4..6],16).map_err(|_|"invalid blue")?))}
fn recolor_blob(b:&[u8],c:(u8,u8,u8))->Result<Vec<u8>,String>{
 let img=image::load_from_memory(b).map_err(|_|"Format d'image non pris en charge : modification refusée pour protéger le package original. Les ressources DST de Sims 4 nécessitent un décodeur dédié.")?;
 let mut rgba=img.to_rgba8();
 for p in rgba.pixels_mut(){
  p[0]=(u16::from(p[0])*u16::from(c.0)/255)as u8;
  p[1]=(u16::from(p[1])*u16::from(c.1)/255)as u8;
  p[2]=(u16::from(p[2])*u16::from(c.2)/255)as u8;
 }
 let mut cur=std::io::Cursor::new(Vec::new());
 image::DynamicImage::ImageRgba8(rgba).write_to(&mut cur,image::ImageFormat::Png)
  .map_err(|e|format!("Impossible d'encoder l'image recolorée : {e}"))?;
 Ok(cur.into_inner())
}
pub fn recolor_package(d:&[u8],selected:usize,color:&str)->Result<Vec<u8>,String>{let rgb=parse_hex_color(color)?;let idx=parse_dbf_index(d)?;let target=idx.entries.get(selected).ok_or("Swatch index out of range")?;if target.rtype!=TYPE_DST_IMAGE{return Err("Selected entry is not a Sims 4 DST image resource".into())}
 let mut items=Vec::new();for(i,e)in idx.entries.iter().enumerate(){if i==selected{items.push((recolor_blob(&extract_resource_bytes(d,e)?,rgb)?,true,e.clone()))}else{items.push((raw_resource_bytes(d,e)?,false,e.clone()))}}
 let mut ix=Vec::new();ix.extend_from_slice(&idx.flags.to_le_bytes());for(b,changed,e)in &items{for(n,v)in[("type",e.rtype),("group",e.group),("hi",e.hi)]{if !idx.constants.contains_key(n){ix.extend_from_slice(&v.to_le_bytes())}}ix.extend_from_slice(&e.lo.to_le_bytes());ix.extend_from_slice(&0u32.to_le_bytes());let n=u32::try_from(b.len()).map_err(|_|"resource exceeds DBPF size limit")?;ix.extend_from_slice(&(if *changed{n}else{e.compressed_size|(if e.extended{0x80000000}else{0})}).to_le_bytes());ix.extend_from_slice(&(if *changed{n}else{e.uncompressed_size}).to_le_bytes());if e.extended&&!*changed{ix.extend_from_slice(&e.compression.to_le_bytes());ix.extend_from_slice(&e.committed.to_le_bytes())}}
 let mut cursor=96usize.checked_add(ix.len()).ok_or("package size overflow")?;let mut p=4usize;for(b,changed,e)in &items{for n in["type","group","hi"]{if !idx.constants.contains_key(n){p+=4}}p+=4;let off=u32::try_from(cursor).map_err(|_|"DBPF v2 offset exceeds 4 GiB")?;ix[p..p+4].copy_from_slice(&off.to_le_bytes());p+=12;if e.extended&&!*changed{p+=4}cursor=cursor.checked_add(b.len()).ok_or("package size overflow")?}
 let mut header=d[..96].to_vec();header[0x24..0x28].copy_from_slice(&(idx.entries.len()as u32).to_le_bytes());header[0x28..0x2c].copy_from_slice(&96u32.to_le_bytes());header[0x2c..0x30].copy_from_slice(&u32::try_from(ix.len()).map_err(|_|"index too large")?.to_le_bytes());let mut out=Vec::with_capacity(cursor);out.extend_from_slice(&header);out.extend_from_slice(&ix);for(b,_,_)in items{out.extend_from_slice(&b)}Ok(out)}
#[cfg(test)]mod tests{use super::*;#[test]fn extracts_zlib_resource_and_checks_declared_size(){use flate2::write::ZlibEncoder;use flate2::Compression;use std::io::Write;let payload=b"valid compressed DBPF resource";let mut encoder=ZlibEncoder::new(Vec::new(),Compression::default());encoder.write_all(payload).unwrap();let compressed=encoder.finish().unwrap();let mut package=vec![0u8;96];package.extend_from_slice(&compressed);let entry=DbfEntry{rtype:TYPE_DST_IMAGE,group:0,hi:0,lo:0,offset:96,compressed_size:compressed.len() as u32,uncompressed_size:payload.len() as u32,compression:DEFLATE,committed:1,extended:true};assert_eq!(extract_resource_bytes(&package,&entry).unwrap(),payload)}#[test]fn rejects_zlib_resource_with_wrong_declared_size(){use flate2::write::ZlibEncoder;use flate2::Compression;use std::io::Write;let mut encoder=ZlibEncoder::new(Vec::new(),Compression::default());encoder.write_all(b"payload").unwrap();let compressed=encoder.finish().unwrap();let mut package=vec![0u8;96];package.extend_from_slice(&compressed);let entry=DbfEntry{rtype:0,group:0,hi:0,lo:0,offset:96,compressed_size:compressed.len() as u32,uncompressed_size:6,compression:DEFLATE,committed:1,extended:true};assert!(extract_resource_bytes(&package,&entry).unwrap_err().contains("size does not match"))}#[test]fn arbitrary_binary_is_not_treated_as_an_image(){assert_eq!(detect_color_from_bytes(&[12,34,56,78,90,12]),None);assert!(recolor_blob(&[12,34,56,78,90,12],(255,0,0)).is_err())}#[test]fn rejects_uncompressed_size_mismatch(){let e=DbfEntry{rtype:0,group:0,hi:0,lo:0,offset:96,compressed_size:4,uncompressed_size:5,compression:0,committed:0,extended:false};assert!(extract_resource_bytes(&[0;100],&e).unwrap_err().contains("size does not match"))}#[test]fn rejects_excessive_resource_size(){let e=DbfEntry{rtype:0,group:0,hi:0,lo:0,offset:96,compressed_size:1,uncompressed_size:MAX_RESOURCE_BYTES+1,compression:0,committed:0,extended:true};assert!(extract_resource_bytes(&[0;128],&e).unwrap_err().contains("256 MiB"))}#[test]fn hex(){assert_eq!(parse_hex_color("#FF0088").unwrap(),(255,0,136));assert!(parse_hex_color("bad").is_err())}#[test]fn parses_minimal_dbpf_v2_index(){let mut d=vec![0u8;132];d[0..4].copy_from_slice(b"DBPF");d[0x24..0x28].copy_from_slice(&1u32.to_le_bytes());d[0x28..0x2c].copy_from_slice(&96u32.to_le_bytes());d[0x2c..0x30].copy_from_slice(&36u32.to_le_bytes());d[96..100].copy_from_slice(&0u32.to_le_bytes());let entry=&mut d[100..132];for(pos,value)in[(0,TYPE_DST_IMAGE),(4,1),(8,2),(12,3),(16,132),(20,0),(24,0),(28,1)]{entry[pos..pos+4].copy_from_slice(&value.to_le_bytes())}assert_eq!(parse_dbf_index(&d).unwrap().entries.len(),1)}#[test]fn rejects_unknown_dbpf_index_flags(){let mut d=vec![0u8;100];d[0..4].copy_from_slice(b"DBPF");d[0x24..0x28].copy_from_slice(&1u32.to_le_bytes());d[0x28..0x2c].copy_from_slice(&96u32.to_le_bytes());d[0x2c..0x30].copy_from_slice(&4u32.to_le_bytes());d[96..100].copy_from_slice(&8u32.to_le_bytes());assert!(parse_dbf_index(&d).unwrap_err().contains("Unsupported DBPF index flags"))}#[test]fn bad_header(){assert!(parse_dbf_index(b"not dbpf").is_err())}#[test]fn resource_bounds(){let e=DbfEntry{rtype:0,group:0,hi:0,lo:0,offset:u32::MAX,compressed_size:5,uncompressed_size:5,compression:0,committed:0,extended:false};assert!(raw_resource_bytes(&[0;96],&e).is_err())}}

pub mod tsr;
