// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// https://polyformproject.org/licenses/noncommercial/1.0.0
// Frame Workshop design artwork: https://creativecommons.org/licenses/by-nc-sa/4.0/
// Frame Workshop | mm | open dist/Frame.scad after running python televisions.py for all TVs.
// Direct template use supports Custom only. TV_OPTIONS and TV_ROWS are build markers.
/* [Television] */
// 0 uses the dimensions below. Other choices load the measured series.
tv = 0; // TV_OPTIONS
custom_body_w = 1124.1;
custom_body_h = 644.9;
custom_body_d = 24.9;
custom_sensor_right = 84.8;
custom_sensor_width = 39.3;
sensor_margin = 6;
/* [Profile] */
// Space per side including any liner or retention material
gap = 1.5;
// Amount of TV border hidden by front face
overlap = 8;
// Base flange. Classical adds 16 mm outside the TV.
flange = 16;
profile = "Classical"; // [Classical,Modern,Veneer]
wall = 2.4;
face = 4;
return_depth = 14;
/* [Joints] */
// Per-side clearance for keys and splice plates
fit = 0.2;
bevel = 0.4;
/* [Edge magnets] */
// Rectangular bar magnetized through thickness, unverified TV locations
mag_length = 20;
mag_height = 10;
mag_thickness = 2;
mag_play = 0.2;
mag_air = 0.3;
// Preferred percent of each rail segment, adjusted for miters and sensor
mag_percent = 50;
mag_back = 2;
/* [Printing] */
// Short bed axis in mm. H2D single nozzle. Custom uses custom_axis.
plate = 256; // [180:A1 mini,256:P1S P1P X1 A1,320:H2D single nozzle,0:Custom]
margin = 5;
custom_axis = 256;
mode = "assembly"; // [assembly,segment,coupon,strap,elbow,trim,trim_coupon,joint_a,joint_b]
// Non-smooth finishes generate real relief on trim and trim_coupon.
texture = "Smooth"; // [Smooth,Stipple,Gesso,Wood]
side = 0; // [0:Top,1:Right,2:Bottom,3:Left]
piece = 1;
show_straps = true;
/* [Hidden] */
// Stable preset ID, width, body height, depth, sensor offset from right, sensor width.
models=[]; // TV_ROWS
row=tv==0?[0,custom_body_w,custom_body_h,custom_body_d,custom_sensor_right,custom_sensor_width]:
    [for(m=models) if(m[0]==tv) m][0];
body_w=row[1];
body_h=row[2];
body_d=row[3];
sensor_right=row[4];
sensor_width=row[5];

classic=profile=="Classical";
assert(texture=="Smooth" || texture=="Stipple" || texture=="Gesso" || texture=="Wood");
trimmed=classic || profile=="Veneer" || texture!="Smooth";
ledge=flange+(classic?16:0);
limit=(plate==0?custom_axis:plate)-2*margin;
// Cross section from outer edge to sight edge. x normalized to 44 mm.
contour=!classic?[[0,1.6],[44,1.6]]:[[0, 4], [1, 5], [2, 5], [2, 8], [3, 8], [3, 10], [3.1363, 11.0353], [3.5359, 12.0], [4.1716, 12.8284], [5.0, 13.4641], [5.9647, 13.8637], [7.0, 14.0], [8.0353, 13.8637], [9.0, 13.4641], [9.8284, 12.8284], [10.4641, 12.0], [10.8637, 11.0353], [11.0, 10.0], [11, 8], [12, 8], [12, 7], [13, 7], [13.1142, 7.574], [13.4393, 8.0607], [13.926, 8.3858], [14.5, 8.5], [15.074, 8.3858], [15.5607, 8.0607], [15.8858, 7.574], [16.0, 7.0], [16, 6], [17, 6], [17.0626, 5.6275], [17.2498, 5.2587], [17.5598, 4.8969], [17.9896, 4.5458], [18.535, 4.2087], [19.1909, 3.8888], [19.9509, 3.5893], [20.8076, 3.313], [21.7529, 3.0626], [22.7776, 2.8404], [23.8718, 2.6487], [25.0251, 2.4893], [26.2263, 2.3636], [27.4638, 2.273], [28.7258, 2.2183], [30.0, 2.2], [32, 2.2], [32, 3.2], [33, 3.2], [33, 4], [34, 4], [34.1224, 4.7725], [34.4775, 5.4695], [35.0305, 6.0225], [35.7275, 6.3776], [36.5, 6.5], [37.2725, 6.3776], [37.9695, 6.0225], [38.5225, 5.4695], [38.8776, 4.7725], [39.0, 4.0], [39, 3], [40, 3], [40, 4], [42, 4], [44, 2]];
assert(classic || profile=="Modern" || profile=="Veneer");
assert(margin>=0 && limit>=50);
assert(trimmed || (mode!="trim" && mode!="trim_coupon"));
outset=ledge+wall+gap;
breadth=outset+overlap;
W=body_w+2*outset;
H=body_h+2*outset;
a=outset+sensor_right-sensor_margin;
b=a+sensor_width+2*sensor_margin;
eps=0.01;
function span(s)=s%2==0?W:H;
function count(s)=ceil(span(s)/limit);
function pitch(s)=span(s)/count(s);
assert(body_w>0 && body_h>0 && body_d>return_depth && return_depth>=4);
assert(gap>=0 && overlap>=2 && wall>=1.6 && face>=2 && flange>=12 && ledge<=40);
assert(sensor_width>=0 && sensor_margin>=0);
assert(sensor_width==0 || (a>breadth && b<W-breadth),"Sensor relief meets corner");
assert(limit>=breadth && min(pitch(0),pitch(1))>breadth+20,"Increase print length or reduce profile");
assert(side>=0 && side<=3 && floor(side)==side);
assert(piece>=1 && floor(piece)==piece && ((mode!="segment" && mode!="trim") || piece<=count(side)+(mode=="trim"?1:0)));
assert(mode=="joint_a" || mode=="joint_b" || mode=="trim" || mode=="trim_coupon" || mode=="assembly" || mode=="segment" || mode=="coupon" || mode=="strap" || mode=="elbow");
echo("Outside",W,H,"Opening",body_w-2*overlap,body_h-2*overlap);
echo("Top/bottom each",count(0),pitch(0),"Sides each",count(1),pitch(1));
echo("Straps",2*(count(0)+count(1))-4,"Elbows",4);
module blank(L) {
    cube([L,breadth,face]);
    translate([0,ledge,face-eps]) cube([L,wall,return_depth+eps]);
}
// Clip ends at 45 degrees, then take one equal-length slice.
module moulding(L) {
    // Transform cross-section XY to YZ, extrude along rail X.
    multmatrix([[0,0,1,0],[1,0,0,0],[0,1,0,0],[0,0,0,1]])
        linear_extrude(L) polygon(concat([[0,0]], [for(v=contour) [v[0]*breadth/44,v[1]]], [[breadth,0]]));
}
// A flat, bed-down plate flips around Y to register keys in the rear pockets.
plate_z=1.8;
seat=plate_z+0.2;
pin=4;
pin_z=0.8;
pw=ledge-4;
mw=mag_length+2*mag_play;
mh=mag_height+2*mag_play;
md=mag_thickness-gap+mag_air;
assert(fit>=0.1 && fit<=0.4 && bevel>=0 && bevel<=0.6);
assert(face>=seat+pin_z+1.1 && ledge<=36 && min(pitch(0),pitch(1))>=72);
assert(mag_length>=4 && mw<=44 && mag_height>=3 && mag_play>=0.1);
assert(mag_air>=0.1 && md>=0.4 && md<=wall-1.2 && mag_thickness>md,"Adjust gap or magnet dimensions");
assert(mag_back>=1 && mag_back+mh<=return_depth-1 && mag_percent>=0 && mag_percent<=100);
function trim_n(s)=count(s)+1;
// Shift the whole run together. Avoid leaving fragile slivers at the sensor.
function safe_shift(s,f)=min([for(j=[0:count(s)-1])
    min(abs((j+f)*pitch(s)-a),abs((j+f)*pitch(s)-b))])>6;
function shift(s)=s!=2 || !sensor_width?0.5:
    let(opts=[for(f=[0.5,0.45,0.55,0.4,0.6]) if(safe_shift(s,f) &&
        min(f,1-f)*pitch(s)>breadth+4) f]) assert(len(opts)>0,"Change plate margin for sensor") opts[0];
function edge(s,j,t=false)=!t?j*pitch(s):j==0?0:j==trim_n(s)?span(s):(j-1+shift(s))*pitch(s);
function width(s,i,t)=edge(s,i,t)-edge(s,i-1,t);
function clamp(v,lo,hi)=min(hi,max(lo,v));
// Choose a complete magnet land on either side of the sensor relief.
// Optional overrides use [side, one-based piece, local center in mm].
// Example only for a verified target on Top-01: [[0,1,76]].
mag_overrides=[];
function mag_x(s,i)=let(p=pitch(s),start=(i-1)*p,r=mw/2+3,
    lo=start+r+(i==1?ledge+wall:0),hi=start+p-r-(i==count(s)?ledge+wall:0),
    overrides=[for(v=mag_overrides) if(v[0]==s && v[1]==i) v[2]],
    ideal=start+(len(overrides)?overrides[0]:p*mag_percent/100),
    ranges=s==2 && sensor_width>0?[[lo,min(hi,a-r)],[max(lo,b+r),hi]]:[[lo,hi]],
    choices=[for(v=ranges) if(v[1]>=v[0]) clamp(ideal,v[0],v[1])])
    assert(len(choices)>0,"No magnet land. Change plate margin or magnet length")
    assert(!len(overrides) || min([for(v=choices) abs(v-ideal)])<0.0001,"Magnet override conflicts with end or sensor")
    len(choices)==1?choices[0]:abs(ideal-choices[0])<=abs(ideal-choices[1])?choices[0]:choices[1];
module magnet(x) {
    translate([x-mw/2,ledge+wall-md,face+mag_back]) cube([mw,md+eps,mh]);
}
// Rear recesses. Corner arms are symmetric about the miter.
module socket(x,y){
    translate([x-pin/2-fit,y-pin/2-fit,face-seat-pin_z-0.15])
        cube([pin+2*fit,pin+2*fit,pin_z+0.2]);
}
module pocket(corner=false){
    translate([0,2-fit,face-seat]) cube([(corner?40:18)+fit,pw+2*fit,seat+eps]);
    if(corner) {
        // The outside rim is restored by clipping the cutter below.
        socket(35,7);
    } else socket(10,ledge/2);
}
module end_seat(corner=false) {
    if(corner) intersection(){
        pocket(true);
        translate([2-fit,-1,0]) cube([50,ledge+2,face+1]);
    } else pocket();
}
// Bevel only the exposed straight seams. Keep the structural contact flat.
module seam(trim=false){
    if(bevel>0) {
        if(trim) multmatrix([[0,0,1,0],[1,0,0,0],[0,1,1,-bevel-eps],[0,0,0,1]])
            linear_extrude(bevel+2*eps)
            polygon(concat([[-1,contour[0][1]]], [for(v=contour) [v[0]*breadth/44,v[1]]],
                [[breadth+1,contour[len(contour)-1][1]],[breadth+1,18],[-1,18]]));
        else if(!trimmed) translate([0,breadth+1,0]) rotate([90,0,0])
            linear_extrude(breadth+2) polygon([[-eps,-eps],[bevel+eps,-eps],[-eps,bevel+eps]]);
    }
}
module segment(s,i,trim=false) {
    L=span(s); x=edge(s,i-1,trim); len=width(s,i,trim);
    first=i==1; last=i==(trim?trim_n(s):count(s));
    assert(len>breadth+3);
    difference(){
        intersection(){
            if(trim) moulding(len); else blank(len);
            linear_extrude(face+return_depth+16)
                polygon([[0,0],[len,0],[len-(last?breadth:0),breadth],[first?breadth:0,breadth]]);
        }
        if(s==2 && sensor_width>0)
            translate([a-x,ledge,-1]) cube([b-a,breadth+1,face+return_depth+16]);
        if(!trim) {
            end_seat(first);
            translate([len,0,0]) mirror([1,0,0]) end_seat(last);
            magnet(mag_x(s,i)-x);
        }
        if(!first) seam(trim);
        if(!last) translate([len,0,0]) mirror([1,0,0]) seam(trim);
    }
}
module key(x,y){
    translate([x-pin/2,y-pin/2,plate_z-eps]) cube([pin,pin,pin_z+eps]);
}
module splice(corner=false){
    difference(){
        union(){
            cube([corner?38:36,pw,plate_z]);
            if(corner) cube([pw,38,plate_z]);
        }
        // Shallow glue channels, vented to the edge.
        for(x=corner?[12,24]:[13,23])
            translate([x-0.5,-1,plate_z-0.4]) cube([1,pw+2,1]);
        if(corner) for(y=[12,24])
            translate([-1,y-0.5,plate_z-0.4]) cube([pw+2,1,1]);
    }
    if(corner){key(33,5);key(5,33);}
    else {key(8,pw/2);key(28,pw/2);}
}
module joint_test(other=false){
    if(other) translate([40,0,0]) mirror([1,0,0]) joint_test();
    else difference(){blank(40);end_seat();seam();}
}
// Relief generator. All coordinates are in print orientation, independent of
// assembly preview. Web fallback uses the same grid and hash in web/print.js.
function q5(t)=round(t*100000)/100000;
function smoothstep(t)=t*t*(3-2*t);
function lerp(a,b,t)=a+(b-a)*t;
// Split 32-bit operations into small exact integers (OpenSCAD numbers are doubles).
function digit(n,i)=floor(n/pow(16,i))%16;
_xor=[for(i=[0:15]) [for(j=[0:15])
    ((i%2+j%2)%2)+2*((floor(i/2)+floor(j/2))%2)+
    4*((floor(i/4)+floor(j/4))%2)+8*((floor(i/8)+floor(j/8))%2)]];
function xorshift(h,bits)=let(t=floor(h/pow(2,bits)))
    floor(h/1048576)*1048576+
    _xor[digit(h,0)][digit(t,0)]+16*_xor[digit(h,1)][digit(t,1)]+
    256*_xor[digit(h,2)][digit(t,2)]+4096*_xor[digit(h,3)][digit(t,3)]+
    65536*_xor[digit(h,4)][digit(t,4)];
function point_hash(i,j)=let(
    h=xorshift((i*374761393+j*668265263)%4294967296,13),
    v=((h%65536)*1274126177+((floor(h/65536)*(1274126177%65536))%65536)*65536)%4294967296)
    xorshift(v,16)/4294967296;
// Cache only the lattice cells the current part uses.
function lattice(x0,x1,dx,dy)=let(base=floor(x0/dx)-1)
    [base,dx,dy,[for(i=[base:ceil(x1/dx)+1])
       [for(j=[0:ceil(breadth/dy)+1]) point_hash(i,j)]]];
function noise_at(grid,x,y)=let(
    u=x/grid[1],v=y/grid[2],i=floor(u)-grid[0],j=floor(v),
    fx=smoothstep(u-floor(u)),fy=smoothstep(v-j),col=grid[3])
    lerp(lerp(col[i][j],col[i+1][j],fx),lerp(col[i][j+1],col[i+1][j+1],fx),fy);
function relief_at(g,x,y)=texture=="Stipple"?.20*noise_at(g[0],x,y):
    texture=="Gesso"?.16*noise_at(g[0],x,y)+.14*noise_at(g[1],x,y):
    .105*(1+sin((2.5*y+5*noise_at(g[0],x,y)+.5*sin(x/20*180/PI))*180/PI))+
    .035*noise_at(g[1],x,y);
function drafted(i)=let(p=contour[i],w=p[0]*breadth/44)
    [w+(i>0 && contour[i-1][0]==p[0]?.012:0),p[1]];
function section_rows(cut)=concat([drafted(0)],
    [for(i=[1:len(contour)-1]) let(p=drafted(i-1),q=drafted(i),n=ceil((q[0]-p[0])/.82))
        for(k=[1:n]) let(t=lerp(p[0],q[0],k/n),prev=lerp(p[0],q[0],(k-1)/n))
        each concat(cut && prev<ledge-1e-6 && t>ledge+1e-6?
            [[ledge,lerp(p[1],q[1],(ledge-p[0])/(q[0]-p[0]))]]:[],
            [[abs(t-ledge)<1e-6?ledge:t,lerp(p[1],q[1],k/n)]])]);
function prior(seq,k)=k==0?0:seq[k-1]+prior(seq,k-1);
function face_id(x,y,stride)=2*(x*stride+y);
// OpenSCAD polyhedra use clockwise winding as seen from the outside.
function rim(p,q)=[[q,q+1,p],[q+1,p+1,p]];
module relief_part(s,i,sample=false){
    x0=sample?0:q5(edge(s,i-1,true));
    x1=sample?50:q5(edge(s,i,true));
    L=x1-x0;
    first=!sample && i==1;
    last=!sample && i==trim_n(s);
    cut=!sample && s==2 && sensor_width>0 && x1>q5(a) && x0<q5(b);
    left=cut?max(0,x1-q5(b)):0;
    right=cut?min(L,x1-q5(a)):0;
    rows=section_rows(cut);
    stride=len(rows);
    cuts=concat([0],[for(x=[left,right]) if(x>1e-5 && x<L-1e-5) x],[L]);
    nr=len(cuts)-1;
    step=texture=="Stipple"?1:1.35;
    ns=[for(r=[0:nr-1]) ceil((cuts[r+1]-cuts[r])/step)];
    heights=[for(r=[0:nr-1]) let(mid=(cuts[r+1]+cuts[r])/2)
        cut && mid>left && mid<right?search(ledge,rows,1,0)[0]:stride-1];
    lattice_pair=texture=="Stipple"?[lattice(x0,x1,1.15,1.15)]:
        texture=="Gesso"?[lattice(x0,x1,3.8,3.8),lattice(x0,x1,1.35,1.35)]:
        [lattice(x0,x1,34,12),lattice(x0,x1,3,1)];
    pts=[for(r=[0:nr-1]) let(n=ns[r])
        for(k=[0:n-(r==nr-1?0:1)]) for(row=rows)
        let(y=row[0],lo=r==0 && last?y:cuts[r],hi=r==nr-1 && first?L-y:cuts[r+1],
            x=lerp(lo,hi,k/n),u=x1-x,
            fade=max(0,min(1,y,breadth-y,first?u-y:1,last?x-y:1,
                cut?norm([max(left-x,0,x-right),max(0,ledge-y)]):1)),
            z=row[1]+fade*relief_at(lattice_pair,u,y))
        each [[x,y,z],[x,y,0]]];
    triangles=[for(r=[0:nr-1]) let(start=prior(ns,r),stop=start+ns[r],h=heights[r],
        lh=r==0?0:heights[r-1],rh=r==nr-1?0:heights[r+1])
        each concat(
        [for(c=[start:stop-1]) let(p=face_id(c,0,stride),q=p+2*stride)
            each concat(rim(p,q),rim(q+2*h,p+2*h))],
        [for(c=[start:stop-1]) for(j=[0:h-1])
            let(p=face_id(c,j,stride),q=p+2*stride,t=q+2,v=p+2)
            each [[t,q,p],[v,t,p],[q+1,t+1,p+1],[t+1,v+1,p+1]]],
        lh<h?[for(j=[lh:h-1]) let(p=face_id(start,j,stride)) each rim(p+2,p)]:[],
        rh<h?[for(j=[rh:h-1]) let(p=face_id(stop,j,stride)) each rim(p,p+2)]:[])];
    polyhedron(points=pts,faces=triangles,convexity=16);
}

module printed(kind,s,i) {
    if(texture!="Smooth" && (kind=="trim" || kind=="trim_coupon"))
        relief_part(s,i,kind=="trim_coupon");
    else
    if(kind=="trim") translate([width(s,i,true),0,0]) mirror([1,0,0]) segment(s,i,true);
    else if(kind=="segment") segment(s,i);
    else if(kind=="strap") splice();
    else if(kind=="elbow") translate([38,0,0]) mirror([1,0,0]) splice(true);
    else if(kind=="coupon") difference(){blank(50);magnet(25);}
    else if(kind=="trim_coupon") moulding(50);
    else if(kind=="joint_a") joint_test();
    else if(kind=="joint_b") joint_test(true);
}
// Split coordinates to preserve sub-mm positions through OpenSCAD echo.
function exact(v)=[for(t=v) [floor(t),round((t-floor(t))*100000)]];
module place(kind,s,i,offset,flip=false,cut=false) {
    origin=[[0,0,0],[W,0,0],[W,H,0],[0,H,0]][s];
    angles=[0,flip?180:0,0];
    // Equivalent pieces share one OpenSCAD invocation within this kit.
    if(kind=="segment" || kind=="trim") {
        t=kind=="trim"; x=edge(s,i-1,t);
        echo(["shape",kind,s,i,width(s,i,t),i==1,i==(t?trim_n(s):count(s)),
              t?(texture=="Smooth"?0:q5(x)):mag_x(s,i)-x,cut?[a-x,b-x]:[]]);
    }
    echo(["place",kind,s,i,exact(origin),s*90,exact(offset),angles,cut]);
    translate(origin) rotate([0,0,s*90]) translate(offset) rotate(angles)
        color(kind=="trim"?"Goldenrod":kind=="segment"?"BurlyWood":"Peru")
            printed(kind,s,i);
}
module rail(s) {
    p=pitch(s);
    for(i=[1:count(s)]) {
        hit=s==2 && sensor_width>0 && (i-1)*p<b && i*p>a;
        echo(["mag",s,i,mag_x(s,i),mag_x(s,i)-(i-1)*p]);
        place("segment",s,i,[(i-1)*p,0,0],false,hit);
    }
    if(trimmed) for(i=[1:trim_n(s)]) {
        hit=s==2 && sensor_width>0 && edge(s,i-1,true)<b && edge(s,i,true)>a;
        place("trim",s,i,[edge(s,i,true),0,0],true,hit);
    }
    if(show_straps) {
        place("elbow",s,1,[40,2,face-seat+plate_z],true);
        if(count(s)>1) for(i=[1:count(s)-1])
            place("strap",s,1,[i*p+18,2,face-seat+plate_z],true);
    }
}
if(mode=="assembly") {
    echo(["sample",pw,face-seat+plate_z]);
    echo(["info",W,H,body_w-2*overlap,body_h-2*overlap,breadth,limit,row,trimmed]);
    echo(["surface",contour,ledge,bevel,exact([a,b]),sensor_width]);
    for(s=[0:3]) rail(s);
} else printed(mode,side,piece);
