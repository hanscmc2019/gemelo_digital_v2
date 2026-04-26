<?php
    

    $MC=json_decode(file_get_contents("http://pages:8080/pages/config.json"),true);

    $htmlmenu='';

    $nn=0;

    foreach ($MC as $s) {
      
        if(!isset($s["file"]) && !isset($s["list"])){
            $htmlmenu.='
            <li class="nav-category">'.$s["title"].'</li>
            ';
        }elseif(isset($s["file"]) && !isset($s["list"])){
            if($active==$s["file"]){
                $pagetitle=$s["title"];
                $pageicon=(isset($s["icon"])?$s["icon"]:"");
                $pagetitlesmall=(isset($s["small"])?$s["small"]:"");
                $htmlmenu.='<li class="active"><a  href="?file='.$s["file"].'">'.$s["title"].'</a></li>';
            }else{
                $htmlmenu.='<li ><a  href="?file='.$s["file"].'">'.$s["title"].'</a></li>';
            }
        }else{
            $nn++;            
            $sm='
            <li class="@active">
            <a  href="#menu_'.$nn.'" data-toggle="collapse" aria-expanded="false">'.
            $s["title"].
            '<span class="sub-nav-icon"> <i class="stroke-arrow"></i> </span>
            </a>
            <ul id="menu_'.$nn.'" class="nav nav-second collapse @in">
            ';
            foreach ($s["list"] as $ss) {
                if($active==$ss["file"]){
                    $sm=str_ireplace("@active","active",$sm);
                    $sm=str_ireplace("@in","in",$sm);
                    $sm.='   
                        <li class="active" ><a href="?file='.$ss["file"].'" >'.$ss["title"] .'</a></li>
                    ';
                    $pagetitle=$ss["title"];
                    $pagetitlesmall=(isset($ss["small"])?$ss["small"]:"");
                    $pageicon=(isset($ss["icon"])?$ss["icon"]:"");
                }else{
                    $sm.='   
                        <li><a href="?file='.$ss["file"].'" >'.$ss["title"] .'</a></li>
                    ';
                }
            }
            $sm.='
            </ul>
            </li>
            ';
            $htmlmenu.=$sm;
        }
    }
    
    print_r($htmlmenu);
?>